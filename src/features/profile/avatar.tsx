import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';

import { radius, space, useTheme } from '@/ui/theme';

import type { StarDrawing } from './letter-glyphs';

const GRID = 100;
const STAR = 4.6;
const LINE = 2.4;
/** At this size or less the lines go and the stars grow, so the shape still reads (design/DESIGN.md §14 Profile, Avatars). */
const COMPACT_UP_TO = 40;
const COMPACT_STAR = 8;

interface AvatarProps {
  drawing: StarDrawing;
  /** Side of the disc, in dp. */
  size: number;
  /** The `star` ring around it, as at the top of Perfil. */
  ring?: boolean;
}

/** The runs of star indexes as one SVG path. */
const linesPath = ({ stars, lines }: StarDrawing): string =>
  lines
    .map((run) => run.map((index, i) => `${i === 0 ? 'M' : 'L'}${stars[index]?.[0]} ${stars[index]?.[1]}`).join(' '))
    .join(' ');

/** A learner's avatar, decoration only: whatever shows it names what it opens. Drawn in Skia, no image files. */
export function Avatar({ drawing, size, ring = false }: AvatarProps) {
  const { colors, category } = useTheme();
  const compact = size <= COMPACT_UP_TO;
  const scale = size / GRID;
  const disc = (
    <Canvas
      style={{ width: size, height: size }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Group transform={[{ scale }]}>
        <Circle cx={GRID / 2} cy={GRID / 2} r={GRID / 2} color={category[drawing.tone].tile} />
        {!compact && (
          <Path
            path={linesPath(drawing)}
            style="stroke"
            strokeWidth={LINE}
            strokeJoin="round"
            strokeCap="round"
            color={colors.onTile}
            opacity={0.85}
          />
        )}
        {drawing.stars.map(([x, y]) => (
          <Circle key={`${x},${y}`} cx={x} cy={y} r={compact ? COMPACT_STAR : STAR} color={colors.onTile} />
        ))}
      </Group>
    </Canvas>
  );
  return ring ? <View style={[styles.ring, { borderColor: colors.star }]}>{disc}</View> : disc;
}

const styles = StyleSheet.create({
  ring: { padding: space.s1, borderWidth: 2, borderRadius: radius.pill },
});
