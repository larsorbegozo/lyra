import { Canvas, Group, LinearGradient, Path, Rect, RoundedRect, vec } from '@shopify/react-native-skia';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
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

const SPARKLE = pointedStar(4, 5, 1.4);
/** The faintest a set of sparkles gets. */
const DIM = 0.2;
/** Twinkles in the gold: shares of the card, near its right edge, never touching, each with its turn in the cycle. */
const SPARKLES = [
  { x: 0.76, y: 0.18, scale: 0.8, phase: 0.2 },
  { x: 0.86, y: 0.15, scale: 1.1, phase: 0.7 },
  { x: 0.95, y: 0.26, scale: 0.8, phase: 0.45 },
  { x: 0.77, y: 0.83, scale: 1, phase: 0.6 },
  { x: 0.87, y: 0.86, scale: 0.7, phase: 0.9 },
  { x: 0.95, y: 0.72, scale: 0.9, phase: 0.1 },
] as const;
/** The ones on the blob, clear of its icon: shares of the blob. */
const BLOB_SPARKLES = [
  { x: 0.16, y: 0.2, scale: 1, phase: 0.15 },
  { x: 0.74, y: 0.18, scale: 0.75, phase: 0.55 },
  { x: 0.18, y: 0.8, scale: 0.7, phase: 0.35 },
  { x: 0.66, y: 0.82, scale: 0.95, phase: 0.8 },
] as const;
/** Where the gold begins to show, as a share of the card, and the steps of its fade. */
const GOLD_FROM = 0.58;
const FADE_STEPS = 12;
/** The glint: its width as a share of the card, how long it takes to cross and how long it rests. */
const GLINT_WIDTH = 0.22;
const GLINT_MS = 1800;
const REST_MS = 2400;
const GLINT_OPACITY = 0.35;
const SKEW = -0.3;
const TWINKLE_MS = 2200;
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
 * along a smooth curve so no edge shows.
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
    </CardCanvas>
  );
}

type Sparkle = { x: number; y: number; scale: number; phase: number; color: string };

/**
 * Half of the sparkles, drawn once on a canvas of their own that only fades: `turn` puts it half a cycle from the other
 * half, so one set brightens while the other dims. With the clock still, both stay partly lit.
 */
function Twinkles({ sparkles, turn, clock }: { sparkles: Sparkle[]; turn: number; clock: SharedValue<number> }) {
  const fade = useAnimatedStyle(() => ({
    opacity: DIM + (1 - DIM) * Math.abs(Math.sin(Math.PI * (clock.get() + turn))),
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, fade]}>
      <Canvas style={StyleSheet.absoluteFill}>
        {sparkles.map((sparkle) => (
          <Group
            key={`${sparkle.x} ${sparkle.y}`}
            transform={[{ translateX: sparkle.x }, { translateY: sparkle.y }, { scale: sparkle.scale }]}
          >
            <Path path={SPARKLE} color={sparkle.color} />
          </Group>
        ))}
      </Canvas>
    </Animated.View>
  );
}

/**
 * Over a completed group's card: a faint white glint that crosses all of it from left to right every few seconds, and
 * sparkles that twinkle in its gold and on its blob. Ambient motion (§6): drawn once and only moved or faded, so it costs
 * too little to need the frame watchdog, and a slow second never cuts a crossing short. Paused out of view; with reduce
 * motion there is no glint and the sparkles stay still.
 */
export function GroupShine({ corner, blobWidth }: { corner: number; blobWidth: number }) {
  const { colors } = useTheme();
  const { width, height, onLayout } = useBox();
  const reduceMotion = useReducedMotion();
  const running = useAmbientInView() && !reduceMotion;
  const crossing = useSharedValue(0);
  const clock = useSharedValue(0.25);

  useEffect(() => {
    if (!running) return;
    crossing.set(
      withRepeat(
        withSequence(withDelay(REST_MS, withTiming(1, { duration: GLINT_MS, easing: Easing.linear })), withTiming(0, { duration: 0 })),
        -1,
      ),
    );
    clock.set(withRepeat(withTiming(1.25, { duration: TWINKLE_MS, easing: Easing.linear }), -1));
    return () => {
      cancelAnimation(crossing);
      cancelAnimation(clock);
      crossing.set(0);
      clock.set(0.25);
    };
  }, [running, crossing, clock]);

  const glint = width * GLINT_WIDTH;
  const lean = height * -SKEW;
  // It rests wholly off the left edge and ends wholly off the right one, its slant included.
  const sweep = useAnimatedStyle(() => ({
    transform: [{ translateX: -(glint + lean) + crossing.get() * (width + glint + lean) }],
  }));
  const sparkles = [
    ...SPARKLES.map((sparkle) => ({ ...sparkle, x: sparkle.x * width, y: sparkle.y * height, color: colors.starlight })),
    ...BLOB_SPARKLES.map((sparkle) => ({ ...sparkle, x: sparkle.x * blobWidth, y: sparkle.y * height, color: colors.onBlob })),
  ];

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: corner }]}
      onLayout={onLayout}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Animated.View style={[styles.glint, { width: glint + lean }, sweep]}>
        <Canvas style={StyleSheet.absoluteFill}>
          <Group transform={[{ translateX: lean }, { skewX: SKEW }]}>
            <Rect x={0} y={0} width={glint} height={height}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(glint, 0)}
                colors={[invisible(colors.onBlob), colors.onBlob, invisible(colors.onBlob)]}
              />
            </Rect>
          </Group>
        </Canvas>
      </Animated.View>
      <Twinkles sparkles={sparkles.filter((sparkle) => sparkle.phase < 0.5)} turn={0} clock={clock} />
      <Twinkles sparkles={sparkles.filter((sparkle) => sparkle.phase >= 0.5)} turn={0.5} clock={clock} />
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  glint: { position: 'absolute', top: 0, bottom: 0, left: 0, opacity: GLINT_OPACITY },
});
