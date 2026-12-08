import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import type { FlameLevel } from '@/core/stats';

import { FLAME, FLAME_CORE } from './icon';
import { useTheme } from './theme';
import { useFrameWatchdog } from './use-frame-watchdog';

// The streak screen's flame (design/DESIGN.md §14, Session results): the flame of the week strip, bigger, alive, and
// bigger still with a longer streak. Drawn on a 32 unit grid with the flame's own 24 unit grid inside, so sparks and
// halo have room around it.

const GRID = 32;
const MARGIN = 4;
const LOOP_MS = 2600;
const BURST_MS = 1200;
const SPARKS = 6;
const BURST_PARTICLES = 14;
/** The size of the flame by level: a small one for a first days, full from a month on. */
const FLAME_SCALE: Record<FlameLevel, number> = { 1: 0.62, 2: 0.82, 3: 1, 4: 1 };
const FLICKER = 0.035;
const CENTER = { x: 16, y: 16 };

interface StreakFlameProps {
  level: FlameLevel;
  /** A milestone day: sparks burst out once as the flame appears. */
  burst: boolean;
  /** The width and height in dp. */
  size: number;
}

/** A spark rising from the flame and fading, its phase offset from the others by its index. */
function Spark({ index, clock, still, color }: { index: number; clock: SharedValue<number>; still: SharedValue<boolean>; color: string }) {
  const side = index % 2 === 0 ? -1 : 1;
  const base = CENTER.x + side * (2 + ((index * 1.7) % 4));
  const phase = useDerivedValue(() => (clock.value + index / SPARKS) % 1);
  const cx = useDerivedValue(() => base + Math.sin((phase.value + index) * Math.PI * 2) * 1.3);
  const cy = useDerivedValue(() => MARGIN + 20 - phase.value * 14);
  const opacity = useDerivedValue(() => (still.value ? 0 : Math.min(1, phase.value * 8) * (1 - phase.value)));
  return <Circle cx={cx} cy={cy} r={0.55} color={color} opacity={opacity} />;
}

/** One particle of the burst a milestone day opens with, going out from the flame's heart. */
function BurstParticle({ index, burst, color }: { index: number; burst: SharedValue<number>; color: string }) {
  const angle = (index / BURST_PARTICLES) * Math.PI * 2;
  const cx = useDerivedValue(() => CENTER.x + Math.cos(angle) * burst.value * 15);
  const cy = useDerivedValue(() => CENTER.y + Math.sin(angle) * burst.value * 15);
  const opacity = useDerivedValue(() => (burst.value === 0 ? 0 : 1 - burst.value));
  return <Circle cx={cx} cy={cy} r={0.6} color={color} opacity={opacity} />;
}

/**
 * The flame, flickering, with sparks rising from level 2, a pulsing halo from level 3 and a second flame at level 4 (on the left:
 * Lyra sits on the right). Reanimated on the UI thread; it stops flickering if frames average over 22 ms (§6) and with
 * reduce motion shows one still flame.
 */
export function StreakFlame({ level, burst, size }: StreakFlameProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const stopped = useFrameWatchdog(!reduceMotion);
  const clock = useSharedValue(0);
  const bursting = useSharedValue(0);
  const still = useDerivedValue(() => reduceMotion || stopped.value);

  useEffect(() => {
    if (reduceMotion) return;
    clock.set(withRepeat(withTiming(1, { duration: LOOP_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(clock);
  }, [reduceMotion, clock]);
  useEffect(() => {
    if (reduceMotion || !burst) return;
    bursting.set(withTiming(1, { duration: BURST_MS, easing: Easing.out(Easing.cubic) }));
    return () => cancelAnimation(bursting);
  }, [reduceMotion, burst, bursting]);

  const flicker = useDerivedValue(() => (still.value ? 1 : 1 + Math.sin(clock.value * Math.PI * 4) * FLICKER));
  const flameTransform = useDerivedValue(() => [{ scaleY: flicker.value }, { scaleX: 1 / Math.sqrt(flicker.value) }]);
  const halo = useDerivedValue(() => (still.value ? 0.3 : 0.25 + Math.sin(clock.value * Math.PI * 2) * 0.12));
  const scale = FLAME_SCALE[level];

  return (
    <Canvas style={{ width: size, height: size }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Group transform={[{ scale: size / GRID }]}>
        {level >= 3 && <Circle cx={CENTER.x} cy={CENTER.y} r={12.2} color={colors.star} style="stroke" strokeWidth={0.4} opacity={halo} />}
        {level >= 4 && <Circle cx={CENTER.x} cy={CENTER.y} r={14.8} color={colors.star} style="stroke" strokeWidth={0.4} opacity={halo} />}
        {level >= 4 && (
          <Group transform={[{ translateX: MARGIN + 1 }, { translateY: MARGIN + 3 }, { scale: 0.5 }]}>
            <Path path={FLAME} color={colors.star} opacity={0.75} />
          </Group>
        )}
        <Group transform={[{ translateX: MARGIN }, { translateY: MARGIN }]}>
          <Group origin={{ x: 12, y: 24 }} transform={[{ scale }]}>
            <Group origin={{ x: 12, y: 24 }} transform={flameTransform}>
              <Path path={FLAME} color={colors.star} />
              <Path path={FLAME_CORE} color={colors.starlight} opacity={0.9} />
            </Group>
          </Group>
        </Group>
        {level >= 2 &&
          Array.from({ length: SPARKS }, (_, index) => (
            <Spark key={index} index={index} clock={clock} still={still} color={colors.star} />
          ))}
        {burst &&
          Array.from({ length: BURST_PARTICLES }, (_, index) => (
            <BurstParticle key={index} index={index} burst={bursting} color={colors.star} />
          ))}
      </Group>
    </Canvas>
  );
}
