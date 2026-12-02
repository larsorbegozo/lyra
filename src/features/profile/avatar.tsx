import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { StyleSheet, View } from 'react-native';

import { radius, space, useTheme } from '@/ui/theme';

import type { StarDrawing } from './letter-glyphs';

const GRID = 100;
const STAR = 4.6;
const LINE = 2.4;
/**
 * At this size or less the lines get thicker and the stars a little smaller, so a letter still reads as a letter and
 * not a clump of dots (seen in the simulator: the W at 36dp with big stars was unreadable; design/DESIGN.md §14 Profile).
 */
const COMPACT_UP_TO = 40;
const COMPACT_STAR = 5.5;
const COMPACT_LINE = 6.5;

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
  const lineWidth = compact ? COMPACT_LINE : LINE;
  const scale = size / GRID;
  // The disc is a plain rounded view, so its edge is exact wherever it lands; only the stars and lines are drawn.
  const disc = (
    <View
      style={{ width: size, height: size, borderRadius: radius.pill, backgroundColor: category[drawing.tone].tile }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Canvas style={{ width: size, height: size }} pointerEvents="none">
        <Group transform={[{ scale }]}>
          <Path
            path={linesPath(drawing)}
            style="stroke"
            strokeWidth={lineWidth}
            strokeJoin="round"
            strokeCap="round"
            color={colors.onTile}
            opacity={compact ? 1 : 0.85}
          />
          {drawing.stars.map(([x, y]) => (
            <Circle key={`${x},${y}`} cx={x} cy={y} r={compact ? COMPACT_STAR : STAR} color={colors.onTile} />
          ))}
        </Group>
      </Canvas>
    </View>
  );
  return ring ? <View style={[styles.ring, { borderColor: colors.star }]}>{disc}</View> : disc;
}

const styles = StyleSheet.create({
  ring: { padding: space.s1, borderWidth: 2, borderRadius: radius.pill },
});
