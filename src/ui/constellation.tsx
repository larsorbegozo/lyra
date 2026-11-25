import { Canvas, Group, Path } from '@shopify/react-native-skia';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { lineKey, nearestStar, SKY_ASPECT } from '@/core/constellation';
import type { StarLevel } from '@/core/constellation';

import { RevealedLines, RevealedStars } from './constellation-reveal';
import type { Reveal } from './constellation-reveal';
import { StarMark } from './star-mark';
import { useTheme } from './theme';
import { useAmbientPulse } from './use-ambient-pulse';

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
  /**
   * The results screen's animation: the stars a session brightened light one by one as `progress` runs from 0 to 1, each
   * after the line that joins it is drawn. `stars` and `lines` are how the sky looks at the end.
   */
  reveal?: Reveal;
  /** Width over height of the card. A wider card stretches the same layout, for a small one on Home. */
  aspectRatio?: number;
}

const LINE_WIDTH = 1;
/** How near a tap must land to a star to choose it, in dp (a finger is wider than a star). */
const TAP_RADIUS = 32;

const LINE_OPACITY = 0.28;

/**
 * A chapter's constellation (design/DESIGN.md §9): night sky, a star per word brighter the better it is known, lines in
 * the order the words were learned. One Skia canvas; the stars that are due pulse together on the UI thread.
 */
export function Constellation({
  stars,
  lines,
  onStarPress,
  accessibilityLabel,
  reveal,
  aspectRatio = SKY_ASPECT,
}: ConstellationProps) {
  const { colors, radius } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const pulse = useAmbientPulse(stars.some((star) => star.due));

  const onLayout = (event: LayoutChangeEvent) => setSize(event.nativeEvent.layout);
  const at = (star: SkyStar) => ({ x: star.x * size.width, y: star.y * size.height });
  const points = new Map(stars.map((star) => [star.id, at(star)]));
  const pathOf = (pairs: readonly (readonly [string, string])[]) =>
    pairs
      .map(([from, to]) => {
        const [a, b] = [points.get(from), points.get(to)];
        return a === undefined || b === undefined ? '' : `M${a.x} ${a.y} L${b.x} ${b.y}`;
      })
      .join(' ');

  // While revealing, the stars and lines the session changed are animated and every other one is drawn as it is.
  const revealedStars = new Set(reveal?.steps.map((step) => step.id));
  const revealedLines = new Set(reveal?.steps.flatMap((step) => (step.line === null ? [] : [lineKey(step.line)])));
  const linePath = pathOf(lines.filter((line) => !revealedLines.has(lineKey(line))));
  const starColors = { star: colors.star, starlight: colors.starlight };
  const drawStar = (star: SkyStar) => <StarMark key={star.id} {...at(star)} level={star.level} colors={starColors} />;
  const fixedStars = stars.filter((star) => !revealedStars.has(star.id));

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
          <Path path={linePath} color={colors.starlight} style="stroke" strokeWidth={LINE_WIDTH} opacity={LINE_OPACITY} />
        )}
        {reveal !== undefined && (
          <RevealedLines reveal={reveal} points={points} colors={starColors} width={LINE_WIDTH} opacity={LINE_OPACITY} />
        )}
        {fixedStars.filter((star) => !star.due).map(drawStar)}
        <Group opacity={pulse}>{fixedStars.filter((star) => star.due).map(drawStar)}</Group>
        {reveal !== undefined && <RevealedStars reveal={reveal} points={points} colors={starColors} />}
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
export type { Reveal } from './constellation-reveal';
