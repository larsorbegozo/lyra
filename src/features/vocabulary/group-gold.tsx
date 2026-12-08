import { Canvas, Group, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import {
  cancelAnimation,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useAmbientInView } from '@/ui/ambient-scope';
import { pointedStar } from '@/ui/pointed-star';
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
/** The night holds up to here, under the name, before turning to gold. */
const NIGHT_UNTIL = 0.5;
/** The glint: how wide it is, where it starts (shares of the card), how long it crosses and how long it rests. */
const GLINT_WIDTH = 0.18;
const GLINT_FROM = 0.45;
const GLINT_MS = 1200;
const REST_MS = 2400;
const GLINT_OPACITY = 0.45;
/** The glint waits this long in view, so the watchdog judges it and not the screen's own loading. */
const SETTLE_MS = 2000;

const roundedPath = (w: number, h: number, r: number) =>
  `M${r} 0 H${w - r} A${r} ${r} 0 0 1 ${w} ${r} V${h - r} A${r} ${r} 0 0 1 ${w - r} ${h} H${r} A${r} ${r} 0 0 1 0 ${h - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;

/**
 * Behind a completed group's card (design/DESIGN.md §14, Learn): violet night on the left turning to gold on the right,
 * a few light sparkles near the right edge, and a glint that crosses the gold every few seconds. The glint is ambient
 * (§6): it runs on the UI thread, pauses out of view, and is left out with reduce motion or on a phone too slow for it.
 */
export function GroupGold({ corner }: { corner: number }) {
  const { colors } = useTheme();
  const [{ width, height }, setBox] = useState({ width: 0, height: 0 });
  const reduceMotion = useReducedMotion();
  const inView = useAmbientInView();
  const [settled, setSettled] = useState(false);
  const running = settled && inView && !reduceMotion;
  const stopped = useFrameWatchdog(running);
  const crossing = useSharedValue(0);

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
        withSequence(withDelay(REST_MS, withTiming(1, { duration: GLINT_MS })), withTiming(0, { duration: 0 })),
        -1,
      ),
    );
    return () => {
      cancelAnimation(crossing);
      crossing.set(0);
    };
  }, [running, crossing]);

  const glint = width * GLINT_WIDTH;
  const transform = useDerivedValue(() => [
    { translateX: width * GLINT_FROM + crossing.get() * width * (1 - GLINT_FROM) },
    { skewX: -0.3 },
  ]);
  const opacity = useDerivedValue(() => (stopped.get() || crossing.get() === 0 ? 0 : GLINT_OPACITY));

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(event: LayoutChangeEvent) => setBox(event.nativeEvent.layout)}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <RoundedRect x={0} y={0} width={width} height={height} r={corner}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(width, 0)}
            colors={[colors.goldNight, colors.goldNight, colors.star]}
            positions={[0, NIGHT_UNTIL, 1]}
          />
        </RoundedRect>
        <Group clip={roundedPath(width, height, corner)}>
          <Group transform={transform} opacity={opacity}>
            <Rect x={0} y={0} width={glint} height={height}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(glint, 0)}
                colors={[invisible(colors.starlight), colors.starlight, invisible(colors.starlight)]}
              />
            </Rect>
          </Group>
        </Group>
        {SPARKLES.map((sparkle) => (
          <Group
            key={sparkle.x}
            transform={[{ translateX: sparkle.x * width }, { translateY: sparkle.y * height }, { scale: sparkle.scale }]}
          >
            <Path path={SPARKLE} color={colors.starlight} />
          </Group>
        ))}
      </Canvas>
    </View>
  );
}
