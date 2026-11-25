import { BlurMask, Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import {
  cancelAnimation,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { nearestStar, SKY_ASPECT } from '@/core/constellation';
import type { StarLevel } from '@/core/constellation';

import { useTheme } from './theme';

export interface SkyStar {
  id: string;
  /** 0 to 1 across the card. */
  x: number;
  /** 0 to 1 down the card. */
  y: number;
  level: StarLevel;
  /** A review is waiting: the star pulses gently (its level is already one step dimmer). */
  due: boolean;
}

interface ConstellationProps {
  stars: readonly SkyStar[];
  /** Pairs of star ids to join, in the order the words were learned. */
  lines: readonly (readonly [string, string])[];
  /** When given, tapping near a star reports it (design/DESIGN.md §9). */
  onStarPress?: (id: string) => void;
  /** What a screen reader says: the stars themselves are not focusable, so say what the sky shows. */
  accessibilityLabel: string;
  /** Width over height of the card. A wider card stretches the same layout, for a small one on Home. */
  aspectRatio?: number;
}

const LINE_WIDTH = 1;
/** How near a tap must land to a star to choose it, in dp (a finger is wider than a star). */
const TAP_RADIUS = 32;
const PULSE_LOW = 0.45;
const PULSE_HALF_MS = 1100;
/** Ambient animation stops if frames average slower than this over a second: below 45 fps (design/DESIGN.md §6). */
const SLOW_FRAME_MS = 22;

// Body radius, glow blur and halo per level: dim outline, soft glow, bright white, bright gold with a halo.
const BODY = [3, 3.4, 4.4, 5.2] as const;
const GLOW = [0, 4, 5, 7] as const;
const HALO_RADIUS = 10;

/**
 * Pulses the stars that are due, between full and `PULSE_LOW`, until the screen is left. It stays still with reduce
 * motion, and stops by itself if the phone cannot keep 45 fps (the stars then hold full strength).
 */
function usePulse(active: boolean) {
  const pulse = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const stopped = useSharedValue(false);
  const elapsed = useSharedValue(0);
  const frames = useSharedValue(0);

  useEffect(() => {
    if (!active || reduceMotion) return;
    pulse.value = withRepeat(
      withSequence(withTiming(PULSE_LOW, { duration: PULSE_HALF_MS }), withTiming(1, { duration: PULSE_HALF_MS })),
      -1,
    );
    return () => {
      cancelAnimation(pulse);
      pulse.value = 1;
    };
  }, [active, reduceMotion, pulse]);

  useFrameCallback((frame) => {
    if (!active || stopped.value || frame.timeSincePreviousFrame === null) return;
    elapsed.value += frame.timeSincePreviousFrame;
    frames.value += 1;
    if (elapsed.value < 1000) return;
    if (elapsed.value / frames.value > SLOW_FRAME_MS) {
      stopped.value = true;
    }
    elapsed.value = 0;
    frames.value = 0;
  });

  // Once stopped the stars hold full strength, so nothing about them changes and nothing redraws.
  return useDerivedValue(() => (stopped.value ? 1 : pulse.value));
}

/**
 * A chapter's constellation (design/DESIGN.md §9): night sky, a star per word brighter the better it is known, lines in
 * the order the words were learned. One Skia canvas; the stars that are due pulse together on the UI thread.
 */
export function Constellation({
  stars,
  lines,
  onStarPress,
  accessibilityLabel,
  aspectRatio = SKY_ASPECT,
}: ConstellationProps) {
  const { colors, radius } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const pulse = usePulse(stars.some((star) => star.due));

  const onLayout = (event: LayoutChangeEvent) => setSize(event.nativeEvent.layout);
  const at = (star: SkyStar) => ({ x: star.x * size.width, y: star.y * size.height });
  const byId = new Map(stars.map((star) => [star.id, star]));
  const linePath = lines
    .map(([from, to]) => {
      const [a, b] = [byId.get(from), byId.get(to)];
      return a === undefined || b === undefined ? '' : `M${at(a).x} ${at(a).y} L${at(b).x} ${at(b).y}`;
    })
    .join(' ');

  const drawStar = (star: SkyStar) => {
    const { x, y } = at(star);
    const gold = star.level === 3;
    const color = gold ? colors.star : colors.starlight;
    return (
      <Group key={star.id}>
        {GLOW[star.level] > 0 && (
          <Circle cx={x} cy={y} r={BODY[star.level] + 2} color={color} opacity={0.5}>
            <BlurMask blur={GLOW[star.level]} style="normal" />
          </Circle>
        )}
        {gold && <Circle cx={x} cy={y} r={HALO_RADIUS} color={color} style="stroke" strokeWidth={1.5} opacity={0.45} />}
        {star.level === 0 ? (
          <Circle cx={x} cy={y} r={BODY[0]} color={color} style="stroke" strokeWidth={1} opacity={0.5} />
        ) : (
          <Circle cx={x} cy={y} r={BODY[star.level]} color={color} opacity={star.level === 1 ? 0.75 : 1} />
        )}
      </Group>
    );
  };

  const onPress = (x: number, y: number) => {
    const id = nearestStar(
      stars.map((star) => ({ id: star.id, ...at(star) })),
      { x, y },
      TAP_RADIUS,
    );
    if (id !== null) onStarPress?.(id);
  };

  const sky = (
    <View
      onLayout={onLayout}
      style={[styles.sky, { aspectRatio, backgroundColor: colors.sky, borderRadius: radius.xl }]}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <Canvas style={styles.canvas} pointerEvents="none">
        {linePath !== '' && (
          <Path path={linePath} color={colors.starlight} style="stroke" strokeWidth={LINE_WIDTH} opacity={0.28} />
        )}
        {stars.filter((star) => !star.due).map(drawStar)}
        <Group opacity={pulse}>{stars.filter((star) => star.due).map(drawStar)}</Group>
      </Canvas>
    </View>
  );

  if (onStarPress === undefined) return sky;
  return (
    <Pressable onPress={(event) => onPress(event.nativeEvent.locationX, event.nativeEvent.locationY)}>{sky}</Pressable>
  );
}

const styles = StyleSheet.create({
  sky: { overflow: 'hidden' },
  canvas: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});
