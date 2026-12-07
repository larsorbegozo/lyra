import { Canvas, Circle, Group, Path, RadialGradient } from '@shopify/react-native-skia';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';

import { lineKey, nearestStar } from '@/core/constellation';
import type { StarLook } from '@/core/constellation';

import { RevealedLines, RevealedStars } from './constellation-reveal';
import type { Reveal } from './constellation-reveal';
import { UnlockingStars } from './constellation-unlock';
import { StarMark, starColorsOf } from './star-mark';
import { invisible, useTheme } from './theme';
import { useAmbientPulse } from './use-ambient-pulse';

export interface SkyStar extends StarLook {
  id: string;
  /** 0 to 1 across the card. */
  x: number;
  /** 0 to 1 down the card. */
  y: number;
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
  /** A part that is still closed: every star is the same very faint dot, with no lines (design/DESIGN.md §9). */
  faint?: boolean;
  /**
   * A part being opened (design/DESIGN.md §9, "Opening a part"): as `unlock` runs from 0 to 1, the stars sweep in from left
   * to right, each from the closed part's faint dot to how `stars` says it looks.
   */
  unlock?: SharedValue<number>;
  /** Width over height of the card; the layout's points stretch to it. */
  aspectRatio: number;
  /** Draws the stars smaller, for a card that holds them close together. */
  starScale?: number;
}

const LINE_WIDTH = 1;
/** How near a tap must land to a star to choose it, in dp (a finger is wider than a star). */
const TAP_RADIUS = 32;

const LINE_OPACITY = 0.28;
/** A closed part's stars: smaller and much fainter than a new word's outline. */
const FAINT = { radius: 2, opacity: 0.3 };
/** How strong the glow behind the stars is at its middle; it fades to the bare sky at the edges. */
const GLOW_OPACITY = 0.12;

/**
 * A chapter's constellation (design/DESIGN.md §9): a star per word brighter the better it is known, lines in the order the
 * words were learned. It has no card: it draws on the sky of a night screen or of Home's horizon, over a soft glow that
 * fades into it (§2). One Skia canvas; the stars that are due pulse together on the UI thread.
 */
export function Constellation({
  stars,
  lines,
  onStarPress,
  accessibilityLabel,
  reveal,
  faint = false,
  unlock,
  aspectRatio,
  starScale = 1,
}: ConstellationProps) {
  const { colors } = useTheme();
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
  const revealedLines = new Set(reveal?.steps.flatMap((step) => step.lines.map(lineKey)));
  const linePath = pathOf(lines.filter((line) => !revealedLines.has(lineKey(line))));
  const starColors = starColorsOf(colors);
  const drawStar = (star: SkyStar) => <StarMark key={star.id} {...at(star)} look={star} colors={starColors} scale={starScale} />;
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
      style={{ aspectRatio }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
    >
      <Canvas style={styles.canvas} pointerEvents="none">
        <Glow width={size.width} height={size.height} color={colors.primary} />
        {linePath !== '' && (
          <Path path={linePath} color={starColors.line} style="stroke" strokeWidth={LINE_WIDTH} opacity={LINE_OPACITY} />
        )}
        {reveal !== undefined && (
          <RevealedLines reveal={reveal} points={points} colors={starColors} width={LINE_WIDTH} opacity={LINE_OPACITY} />
        )}
        {unlock !== undefined ? (
          <UnlockingStars
            stars={stars.map((star) => ({ ...star, ...at(star), across: star.x }))}
            sweep={unlock}
            colors={starColors}
            faint={FAINT}
            scale={starScale}
          />
        ) : faint ? (
          stars.map((star) => {
            const { x, y } = at(star);
            return <Circle key={star.id} cx={x} cy={y} r={FAINT.radius} color={starColors.line} opacity={FAINT.opacity} />;
          })
        ) : (
          <>
            {fixedStars.filter((star) => !star.due).map(drawStar)}
            <Group opacity={pulse}>{fixedStars.filter((star) => star.due).map(drawStar)}</Group>
          </>
        )}
        {reveal !== undefined && <RevealedStars reveal={reveal} points={points} colors={starColors} />}
      </Canvas>
    </View>
  );

  if (onStarPress === undefined) return sky;
  return (
    <Pressable onPress={(event) => onPress(event.nativeEvent.locationX, event.nativeEvent.locationY)}>{sky}</Pressable>
  );
}

interface GlowProps {
  width: number;
  height: number;
  color: string;
}

/**
 * A soft oval of light behind the stars, so the constellation reads as the brightest part of the sky instead of a box. It
 * is a circle stretched to the canvas, fading from `color` at its middle to nothing at its edge, so it meets whatever sky
 * is behind it without a seam.
 */
function Glow({ width, height, color }: GlowProps) {
  if (width === 0 || height === 0) return null;
  const radius = height / 2;
  const center = { x: width / 2, y: radius };
  return (
    <Group transform={[{ scaleX: width / height }]} origin={center} opacity={GLOW_OPACITY}>
      <Circle c={center} r={radius}>
        <RadialGradient c={center} r={radius} colors={[color, invisible(color)]} />
      </Circle>
    </Group>
  );
}

const styles = StyleSheet.create({
  canvas: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});
export type { Reveal } from './constellation-reveal';
