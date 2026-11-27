import { Canvas, Circle, Group, Path, RadialGradient } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import {
  useAnimatedReaction,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { scatterStars } from '@/core/constellation';

import { duration, useTheme } from './theme';

// Rays and sparkles of the results screen (design/DESIGN.md §14). 24 sparkles, within the 60 a burst may draw (§6).
const RAYS = 10;
const RAY_HALF_ANGLE = Math.PI / 40;
const SPARKLES = scatterStars(24, 'celebration').map((point, index) => ({
  angle: (index / 24) * Math.PI * 2 + point.x * 0.4,
  /** Where it starts, as a share of the glow's radius. */
  from: 0.2 + point.y * 0.25,
  r: 1 + (index % 3) * 0.5,
}));
/** How far the sparkles fly, as a share of the glow's radius. */
const SPARKLE_TRAVEL = 0.35;
const GLOW_OPACITY = 0.4;
const RAY_OPACITY = 0.16;

interface CelebrationGlowProps {
  /** 0 to 1: how bright the glow is. It grows as the session's stars light. */
  strength: SharedValue<number>;
  /** 0 to 1: the sparkles' flight outward, once the stars have lit. At 0 and at 1 there are none. */
  burst: SharedValue<number>;
}

/**
 * A warm glow with soft rays behind the results' constellation, and a short burst of gold sparkles when its stars have lit
 * (design/DESIGN.md §14). It fills its parent, fades into the night sky at its edges and catches no touches. One Skia
 * canvas; it moves only while `strength` and `burst` change.
 */
export function CelebrationGlow({ strength, burst }: CelebrationGlowProps) {
  const { colors } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  // A circle as tall as the canvas, stretched to its width, so the glow is an oval that meets the sky on every side.
  const center = { x: size.width / 2, y: size.height / 2 };
  const radius = size.height / 2;
  const stretch = size.height === 0 ? 1 : size.width / size.height;

  const rays = useMemo(() => {
    const at = (angle: number) => `${center.x + Math.cos(angle) * radius} ${center.y + Math.sin(angle) * radius}`;
    return Array.from({ length: RAYS }, (_, index) => {
      const angle = (index / RAYS) * Math.PI * 2;
      return `M${center.x} ${center.y} L${at(angle - RAY_HALF_ANGLE)} L${at(angle + RAY_HALF_ANGLE)} Z`;
    }).join(' ');
  }, [center.x, center.y, radius]);

  const glowOpacity = useDerivedValue(() => strength.value * GLOW_OPACITY);
  const rayOpacity = useDerivedValue(() => strength.value * RAY_OPACITY);
  const sparkleOpacity = useDerivedValue(() => (burst.value > 0 && burst.value < 1 ? 1 - burst.value : 0));
  const sparkleTransform = useDerivedValue(() => [{ scale: 1 + burst.value * SPARKLE_TRAVEL }]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(event: LayoutChangeEvent) => setSize(event.nativeEvent.layout)}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {size.width > 0 && (
        <Canvas style={StyleSheet.absoluteFill}>
          <Group transform={[{ scaleX: stretch }]} origin={center}>
            <Group opacity={glowOpacity}>
              <Circle c={center} r={radius}>
                <RadialGradient
                  c={center}
                  r={radius}
                  colors={[colors.star, colors.primary, colors.sky]}
                  positions={[0, 0.35, 0.85]}
                />
              </Circle>
            </Group>
            <Group opacity={rayOpacity}>
              <Path path={rays}>
                <RadialGradient c={center} r={radius} colors={[colors.star, colors.sky]} />
              </Path>
            </Group>
            <Group opacity={sparkleOpacity} transform={sparkleTransform} origin={center}>
              {SPARKLES.map((sparkle, index) => (
                <Circle
                  key={index}
                  cx={center.x + Math.cos(sparkle.angle) * sparkle.from * radius}
                  cy={center.y + Math.sin(sparkle.angle) * sparkle.from * radius}
                  r={sparkle.r}
                  color={colors.star}
                />
              ))}
            </Group>
          </Group>
        </Canvas>
      )}
    </View>
  );
}

/** The glow at its faintest, before any star has lit; it grows to full as they do. */
const STRENGTH_START = 0.4;

/**
 * Drives `CelebrationGlow` from the results' reveal: the glow grows with `lit` (0 to 1, the stars lighting; undefined when
 * there are none, so it is full at once), and the sparkles fly once, for `duration.celebrateMax`, when it reaches 1. With
 * reduce motion there are no sparkles (design/DESIGN.md §6).
 */
export function useCelebration(lit: SharedValue<number> | undefined) {
  const reduceMotion = useReducedMotion();
  const full = useSharedValue(1);
  const progress = lit ?? full;
  const burst = useSharedValue(0);
  const strength = useDerivedValue(() => STRENGTH_START + (1 - STRENGTH_START) * progress.value);

  useAnimatedReaction(
    () => progress.value >= 1,
    (done, wasDone) => {
      if (done && wasDone !== true && !reduceMotion) burst.value = withTiming(1, { duration: duration.celebrateMax });
    },
    [reduceMotion],
  );

  return { strength, burst };
}
