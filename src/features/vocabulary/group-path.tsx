import { Canvas, Circle } from '@shopify/react-native-skia';
import type { Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import type { FlatList } from 'react-native';
import Animated from 'react-native-reanimated';
import type { ScrollHandlerProcessed } from 'react-native-reanimated';

import type { StarLook } from '@/core/constellation';
import { StarMark } from '@/ui/star-mark';
import { categoryKeyOf, screenGutter, space, useTheme } from '@/ui/theme';

import { GroupCard } from './group-card';
import type { GroupTile } from './palabras';

/** A group's star is drawn this much bigger than a word's on a card of the sky, so it reads on the path. */
const NODE_SCALE = 1.3;
/** The disc of background behind the star, so the line stops short of it. */
const NODE_CLEARING = 11;
/** The path's line, in dp. */
const LINE_WIDTH = 2;

/**
 * A group's node on the path (design/DESIGN.md §14, Learn): a star drawn as §9 draws a word's, at the group's level, in
 * its category's color. Decoration: the card beside it carries the label.
 */
function PathNode({ star, color }: { star: StarLook; color: string }) {
  const { colors, size } = useTheme();
  const middle = size.pathRail / 2;
  const starColors = { state: { new: color, learning: color, familiar: color, mastered: color }, line: colors.surface };
  return (
    <Canvas
      style={{ width: size.pathRail, height: size.pathRail }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Circle cx={middle} cy={middle} r={NODE_CLEARING} color={colors.background} />
      <StarMark x={middle} y={middle} look={star} colors={starColors} scale={NODE_SCALE} />
    </Canvas>
  );
}

function PathStep({ tile, first, last }: { tile: GroupTile; first: boolean; last: boolean }) {
  const { colors, category, size } = useTheme();
  return (
    <View style={styles.step}>
      <View style={[styles.rail, { width: size.pathRail }]}>
        {/* The line runs through the whole step, gap included, so it reads as one line; it starts and ends at a star. */}
        <View
          style={[
            styles.line,
            { backgroundColor: colors.border, left: (size.pathRail - LINE_WIDTH) / 2 },
            first && styles.fromMiddle,
            last && styles.toMiddle,
          ]}
        />
        <PathNode star={tile.star} color={category[categoryKeyOf(tile.color)].fill} />
      </View>
      <View style={styles.card}>
        <GroupCard tile={tile} />
      </View>
    </View>
  );
}

/**
 * Palabras' groups as one path, in the pack's order (design/DESIGN.md §14, Learn): a line down the left with a star per
 * group, and its card beside it. Virtualized. Its scroll drives the band above it, so it takes a worklet handler.
 */
export function GroupPath({
  tiles,
  topInset,
  bottomClearance,
  onScroll,
  ref,
}: {
  tiles: readonly GroupTile[];
  /** Room for what floats over its top (the band and the search). */
  topInset: number;
  bottomClearance: number;
  onScroll: ScrollHandlerProcessed<Record<string, unknown>>;
  ref: Ref<FlatList<GroupTile>>;
}) {
  return (
    <Animated.FlatList
      ref={ref}
      data={tiles}
      keyExtractor={(tile) => tile.id}
      renderItem={({ item, index }) => <PathStep tile={item} first={index === 0} last={index === tiles.length - 1} />}
      onScroll={onScroll}
      scrollEventThrottle={16}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={[styles.path, { paddingTop: topInset, paddingBottom: bottomClearance }]}
    />
  );
}

const styles = StyleSheet.create({
  path: { paddingLeft: space.s3, paddingRight: screenGutter },
  step: { flexDirection: 'row', alignItems: 'stretch' },
  rail: { alignItems: 'center', justifyContent: 'center', marginRight: space.s2 },
  line: { position: 'absolute', top: 0, bottom: 0, width: LINE_WIDTH },
  fromMiddle: { top: '50%' },
  toMiddle: { bottom: '50%' },
  // The gap between cards belongs to the step above, so the line crosses it.
  card: { flex: 1, paddingVertical: space.s2 },
});
