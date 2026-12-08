import { Canvas, Group, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { useAmbientInView } from '@/ui/ambient-scope';
import { pointedStar } from '@/ui/pointed-star';
import { alphaStops, rgbOf } from '@/ui/radial-fade';
import { invisible, useTheme } from '@/ui/theme';
import { useFrameWatchdog } from '@/ui/use-frame-watchdog';

const SPARKLE = pointedStar(4, 5, 1.4);
/** Placed by hand in shares of the card: near the right edge, above and below the pills, never touching each other. */
const SPARKLES = [
  { x: 0.68, y: 0.18, scale: 0.7 },
  { x: 0.8, y: 0.15, scale: 1.1 },
  { x: 0.94, y: 0.24, scale: 0.8 },
  { x: 0.73, y: 0.82, scale: 1 },
  { x: 0.85, y: 0.86, scale: 0.6 },
  { x: 0.95, y: 0.74, scale: 0.9 },
] as const;
/** The ones that twinkle on the blob, clear of its icon: shares of the blob, each with its turn in the cycle. */
const TWINKLES = [
  { x: 0.16, y: 0.2, scale: 1, phase: 0 },
  { x: 0.74, y: 0.18, scale: 0.75, phase: 0.55 },
  { x: 0.18, y: 0.8, scale: 0.7, phase: 0.3 },
  { x: 0.66, y: 0.82, scale: 0.95, phase: 0.8 },
] as const;
/** Where the gold begins to show, as a share of the card, and the steps of its fade. */
const GOLD_FROM = 0.3;
const FADE_STEPS = 12;
/** The glint: its width as a share of the card, how long it takes to cross and how long it rests. */
const GLINT_WIDTH = 0.22;
const GLINT_MS = 1800;
const REST_MS = 2400;
const GLINT_OPACITY = 0.4;
const SKEW = -0.3;
const TWINKLE_MS = 2200;
/** The animation waits this long in view, so the watchdog judges it and not the screen's own loading. */
const SETTLE_MS = 2000;

const roundedPath = (w: number, h: number, r: number) =>
  `M${r} 0 H${w - r} A${r} ${r} 0 0 1 ${w} ${r} V${h - r} A${r} ${r} 0 0 1 ${w - r} ${h} H${r} A${r} ${r} 0 0 1 0 ${h - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;

function useBox() {
  const [box, setBox] = useState({ width: 0, height: 0 });
  return { ...box, onLayout: (event: LayoutChangeEvent) => setBox(event.nativeEvent.layout) };
}

/** A canvas over the whole card that no one can touch or hear. */
function CardCanvas({ onLayout, children }: { onLayout: (event: LayoutChangeEvent) => void; children: React.ReactNode }) {
  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={onLayout}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Canvas style={StyleSheet.absoluteFill}>{children}</Canvas>
    </View>
  );
}

/**
 * Behind a completed group's card (design/DESIGN.md §14, Learn): the card's own color fading into gold toward the right,
 * along a smooth curve so no edge shows, with a few light sparkles near that side.
 */
export function GroupGold({ corner }: { corner: number }) {
  const { colors } = useTheme();
  const { width, height, onLayout } = useBox();
  const fade = useMemo(
    () =>
      alphaStops(
        Array.from({ length: FADE_STEPS + 1 }, (_, index) => {
          const t = index / FADE_STEPS;
          return [GOLD_FROM + t * (1 - GOLD_FROM), t * t * (3 - 2 * t)] as const;
        }),
        rgbOf(colors.star),
      ),
    [colors.star],
  );

  return (
    <CardCanvas onLayout={onLayout}>
      <RoundedRect x={0} y={0} width={width} height={height} r={corner}>
        <LinearGradient start={vec(0, 0)} end={vec(width, 0)} colors={fade.colors} positions={fade.positions} />
      </RoundedRect>
      {SPARKLES.map((sparkle) => (
        <Group
          key={sparkle.x}
          transform={[{ translateX: sparkle.x * width }, { translateY: sparkle.y * height }, { scale: sparkle.scale }]}
        >
          <Path path={SPARKLE} color={colors.starlight} />
        </Group>
      ))}
    </CardCanvas>
  );
}

function Twinkle({
  x,
  y,
  scale,
  phase,
  clock,
  stopped,
  color,
}: {
  x: number;
  y: number;
  scale: number;
  phase: number;
  clock: SharedValue<number>;
  stopped: SharedValue<boolean>;
  color: string;
}) {
  // From nothing to full and back once a cycle; still (clock at 0, or the phone too slow) the first is dark and the
  // others partly lit.
  const light = useDerivedValue(() => Math.sin(Math.PI * (((stopped.get() ? 0 : clock.get()) + phase) % 1)));
  const transform = useDerivedValue(() => [
    { translateX: x },
    { translateY: y },
    { scale: scale * (0.5 + light.get() * 0.7) },
  ]);
  return (
    <Group transform={transform} opacity={light}>
      <Path path={SPARKLE} color={color} />
    </Group>
  );
}

/**
 * Over a completed group's card: a glint that crosses all of it from left to right every few seconds, and sparkles that
 * twinkle on its blob. Ambient motion (§6): on the UI thread, paused out of view, and left out with reduce motion or on a
 * phone too slow for it.
 */
export function GroupShine({ corner, blobWidth }: { corner: number; blobWidth: number }) {
  const { colors } = useTheme();
  const { width, height, onLayout } = useBox();
  const reduceMotion = useReducedMotion();
  const inView = useAmbientInView();
  const [settled, setSettled] = useState(false);
  const running = settled && inView && !reduceMotion;
  const stopped = useFrameWatchdog(running);
  const crossing = useSharedValue(0);
  const clock = useSharedValue(0);

  useEffect(() => {
    if (!inView) return;
    const timer = setTimeout(() => setSettled(true), SETTLE_MS);
    return () => {
      clearTimeout(timer);
      setSettled(false);
    };
  }, [inView]);

  useEffect(() => {
    if (!running) return;
    crossing.set(
      withRepeat(
        withSequence(withDelay(REST_MS, withTiming(1, { duration: GLINT_MS, easing: Easing.linear })), withTiming(0, { duration: 0 })),
        -1,
      ),
    );
    clock.set(withRepeat(withTiming(1, { duration: TWINKLE_MS, easing: Easing.linear }), -1));
    return () => {
      cancelAnimation(crossing);
      cancelAnimation(clock);
      crossing.set(0);
      clock.set(0);
    };
  }, [running, crossing, clock]);

  const glint = width * GLINT_WIDTH;
  // From wholly off the left edge to wholly off the right one, its slant included.
  const lean = height * -SKEW;
  const transform = useDerivedValue(() => [
    { translateX: -glint + crossing.get() * (width + glint + lean) },
    { skewX: SKEW },
  ]);
  const opacity = useDerivedValue(() => (stopped.get() || crossing.get() === 0 ? 0 : GLINT_OPACITY));

  return (
    <CardCanvas onLayout={onLayout}>
      <Group clip={roundedPath(width, height, corner)}>
        <Group transform={transform} opacity={opacity}>
          <Rect x={0} y={0} width={glint} height={height}>
            {/* Gold edges show on a light card, the light core on gold. */}
            <LinearGradient
              start={vec(0, 0)}
              end={vec(glint, 0)}
              colors={[invisible(colors.star), colors.star, colors.starlight, colors.star, invisible(colors.star)]}
            />
          </Rect>
        </Group>
      </Group>
      {TWINKLES.map((twinkle) => (
        <Twinkle
          key={twinkle.phase}
          x={twinkle.x * blobWidth}
          y={twinkle.y * height}
          scale={twinkle.scale}
          phase={twinkle.phase}
          clock={clock}
          stopped={stopped}
          color={colors.onBlob}
        />
      ))}
    </CardCanvas>
  );
}
