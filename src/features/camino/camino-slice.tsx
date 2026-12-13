import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GroupIconShape } from '@/ui/group-icon';
import { categoryKeyOf, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { CaminoLive } from './camino-live';
import { slotsOf } from './camino-model';
import type { CaminoSlice } from './camino-model';
import { PartStars } from './part-stars';
import { ABOVE, BELOW, CHECK_PATH, LINE, LOCK_BODY, LOCK_SHACKLE, NODE, connectorPath, nodePosition, shade, sliceHeight } from './camino-geometry';

interface Colors {
  fill: string;
  idle: string;
  line: string;
  lineDone: string;
  ink: string;
  star: string;
  check: string;
  onCheck: string;
  review: string;
}

/** Fades a slice the further it is past the learner's next step, so the road ahead looks unwalked. */
const fadeOf = (ahead: number): number => Math.max(0.4, 1 - ahead * 0.1);
/** The icon inside a node, and the badge of a done one. */
const ICON = 30;
const BADGE = 11;

// Skia draws in its own React tree, so the theme is not available inside it: colors come in as props.
function Check({ cx, cy, color, ring }: { cx: number; cy: number; color: string; ring: string }) {
  const x = cx + NODE / 2 - 6;
  const y = cy - NODE / 2 + 6;
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Circle cx={0} cy={0} r={BADGE + 2} color={ring} />
      <Circle cx={0} cy={0} r={BADGE} color={color} />
      <Path path={CHECK_PATH} color={ring} style="stroke" strokeWidth={2.6} strokeCap="round" strokeJoin="round" />
    </Group>
  );
}

function Lock({ cx, cy, color }: { cx: number; cy: number; color: string }) {
  return (
    <Group transform={[{ translateX: cx }, { translateY: cy }]}>
      <Path path={LOCK_BODY} color={color} />
      <Path path={LOCK_SHACKLE} color={color} style="stroke" strokeWidth={3} />
    </Group>
  );
}

function nodesOf(slice: CaminoSlice, width: number, c: Colors) {
  const slots = slotsOf(slice);
  const drawn = [];
  for (let j = slots - 1; j >= 0; j--) {
    const here = nodePosition(slice.start, slots, j, width);
    const above = nodePosition(slice.start, slots, j + 1, width);
    const tile = slice.tiles[j];
    const reached = tile === undefined ? slice.completed : tile.status === 'done';
    drawn.push(
      <Path key={`line${j}`} path={connectorPath(here, above)} color={reached ? c.lineDone : c.line} style="stroke" strokeWidth={LINE} strokeCap="round" />,
    );
  }
  for (let j = slots - 1; j >= 0; j--) {
    const { cx, cy } = nodePosition(slice.start, slots, j, width);
    const tile = slice.tiles[j];
    if (tile === undefined) {
      // The end of a part: its stars, dim until the part is completed.
      drawn.push(
        <Group key="stars" opacity={slice.completed && !slice.placed ? 1 : 0.45}>
          <Circle cx={cx} cy={cy} r={NODE / 2 - 8} color={c.idle} />
          <PartStars cx={cx} cy={cy} count={slice.completed && !slice.placed ? slice.stars : 0} lit={c.star} unlit={c.ink} />
        </Group>,
      );
      continue;
    }
    const done = tile.status === 'done';
    const now = tile.status === 'next';
    const body = done ? (slice.kind === 'review' ? c.review : c.fill) : now ? c.fill : c.idle;
    drawn.push(
      <Group key={tile.nodeId}>
        <Circle cx={cx} cy={cy + 4} r={NODE / 2} color={shade(body, 0.6)} />
        <Circle cx={cx} cy={cy} r={NODE / 2} color={body} />
        {tile.status === 'todo' ? (
          <Lock cx={cx} cy={cy} color={c.ink} />
        ) : (
          <Group transform={[{ translateX: cx - ICON / 2 }, { translateY: cy - ICON / 2 }]}>
            <GroupIconShape name={slice.kind === 'review' ? 'clock' : slice.icon} color={c.onCheck} side={ICON} />
          </Group>
        )}
        {done ? <Check cx={cx} cy={cy} color={c.check} ring={c.onCheck} /> : null}
      </Group>,
    );
  }
  return drawn;
}

interface CaminoSliceProps {
  slice: CaminoSlice;
  width: number;
  /** Whether the halo of the next step moves (not with reduce motion). */
  animate: boolean;
  onStart: () => void;
  /** Opens the gift of a completed part. */
  onOpenPart: (partId: string) => void;
}

/**
 * One part of the path, or one review node: a canvas drawn once, with its labels as text over it. The list virtualizes
 * the slices, so scrolling moves finished pictures. What moves (the halo of the next step) is a second, small canvas,
 * only in the slice that has the next step.
 */
export const CaminoSliceView = memo(function CaminoSliceView({ slice, width, animate, onStart, onOpenPart }: CaminoSliceProps) {
  const { t } = useTranslation();
  const { colors, category } = useTheme();
  const slots = slotsOf(slice);
  const height = sliceHeight(slots);
  const fill = category[categoryKeyOf(slice.color)].fill;
  const palette: Colors = {
    fill,
    idle: colors.surfaceSunken,
    line: colors.border,
    lineDone: colors.primary,
    ink: colors.textMuted,
    star: colors.star,
    check: colors.correct,
    onCheck: colors.onTile,
    review: colors.primary,
  };
  const nextIndex = slice.tiles.findIndex((tile) => tile.status === 'next');
  const next = slice.hasNext ? nodePosition(slice.start, slots, nextIndex, width) : null;
  const title = slice.kind === 'review' ? t('camino.reviewTitle') : t('camino.partTitle', { group: slice.groupTitle, number: slice.number });
  const label =
    slice.kind === 'review'
      ? t('camino.reviewLabel')
      : t(slice.placed ? 'camino.partPlacedLabel' : 'camino.partLabel', {
          group: slice.groupTitle,
          number: slice.number,
          done: slice.tiles.filter((tile) => tile.status === 'done').length,
          count: slice.tiles.length,
          stars: slice.stars,
        });
  const first = nodePosition(slice.start, slots, 0, width);
  // A completed part's stars node opens its gift. It is its own button, so the slice is not one element then.
  const gift = slice.completed && !slice.placed ? nodePosition(slice.start, slots, slice.tiles.length, width) : null;
  return (
    <View style={{ height }} accessible={!slice.hasNext && gift === null} accessibilityLabel={label}>
      <Canvas style={{ position: 'absolute', top: -ABOVE, left: 0, width, height: height + ABOVE + BELOW }} pointerEvents="none">
        <Group transform={[{ translateY: ABOVE }]} opacity={fadeOf(slice.ahead)}>
          {nodesOf(slice, width, palette)}
        </Group>
      </Canvas>
      {next !== null ? <CaminoLive cx={next.cx} cy={next.cy} width={width} height={height} animate={animate} /> : null}
      <ThemedText
        variant="label"
        numberOfLines={2}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.title, titleBox(first.cx, first.cy, width), { opacity: fadeOf(slice.ahead) }]}
      >
        {title}
      </ThemedText>
      {next !== null ? (
        <Pressable
          onPress={onStart}
          accessibilityRole="button"
          accessibilityLabel={t('camino.startStep')}
          style={{ position: 'absolute', left: next.cx - NODE / 2, top: next.cy - NODE / 2, width: NODE, height: NODE }}
        />
      ) : null}
      {gift !== null ? (
        <Pressable
          onPress={() => onOpenPart(slice.id)}
          accessibilityRole="button"
          accessibilityLabel={label}
          style={{ position: 'absolute', left: gift.cx - NODE / 2, top: gift.cy - NODE / 2, width: NODE, height: NODE }}
        />
      ) : null}
      {slice.placed ? (
        <View style={[styles.placed, { backgroundColor: colors.surface, borderColor: colors.border, top: height / 2 - space.s3 }]}>
          <ThemedText variant="caption" color="textMuted">
            {t('camino.placed')}
          </ThemedText>
        </View>
      ) : null}
    </View>
  );
});

/** The label sits beside the node, on the side away from the middle, so the line never runs through it. */
function titleBox(cx: number, cy: number, width: number) {
  const room = Math.max(0, (width / 2 > cx ? width - cx : cx) - NODE / 2 - space.s2 * 2);
  const box = Math.min(room, NODE * 2);
  return width / 2 > cx
    ? { left: cx + NODE / 2 + space.s2, width: box, top: cy - space.s4, textAlign: 'left' as const }
    : { left: cx - NODE / 2 - space.s2 - box, width: box, top: cy - space.s4, textAlign: 'right' as const };
}

const styles = StyleSheet.create({
  title: { position: 'absolute' },
  placed: { position: 'absolute', left: space.s4, borderWidth: 1, borderRadius: 999, paddingHorizontal: space.s3, paddingVertical: space.s1 },
});
