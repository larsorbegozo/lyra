import { Canvas, Circle, Group, Image, Path } from '@shopify/react-native-skia';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { SkImage } from '@shopify/react-native-skia';
import { useTranslation } from 'react-i18next';

import { GroupIconShape } from '@/ui/group-icon';
import { nightScene, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { CaminoLive } from './camino-live';
import { slotsOf } from './camino-model';
import type { CaminoSlice } from './camino-model';
import type { NodeArt } from './node-art';
import { PartStars } from './part-stars';
import { ABOVE, BELOW, LINE, NODE, connectorPath, nodePosition, sliceHeight } from './camino-geometry';

interface Colors {
  ink: string;
  star: string;
  unlit: string;
}

/** How much of its own color a node not reached yet keeps, over the night behind it. */
const LOCKED = 0.45;

/** The icon inside a node, and the size of each piece of node art, in dp. */
const ICON = 30;
const SIZE = { current: NODE, available: 58, locked: 54, lock: 28, check: 24, amberHalo: 96, violetHalo: 88 };

// Skia draws in its own React tree, so the theme is not available inside it: colors and art come in as props.
function Art({ image, cx, cy, side }: { image: SkImage | null; cx: number; cy: number; side: number }) {
  return <Image image={image} x={cx - side / 2} y={cy - side / 2} width={side} height={side} />;
}

/** A node not reached yet: dimmed, over a solid disc so the line never shows through. */
function Locked({ art, cx, cy, children }: { art: NodeArt; cx: number; cy: number; children?: React.ReactNode }) {
  return (
    <>
      <Circle cx={cx} cy={cy} r={SIZE.locked / 2 - 1} color={nightScene.panelSky} />
      <Group opacity={LOCKED}>
        <Art image={art.locked} cx={cx} cy={cy} side={SIZE.locked} />
        {children}
      </Group>
    </>
  );
}

function nodesOf(slice: CaminoSlice, width: number, art: NodeArt, c: Colors) {
  const slots = slotsOf(slice);
  const lines = [];
  for (let j = slots - 1; j >= 0; j--) {
    lines.push(connectorPath(slice.start + j, nodePosition(slice.start, slots, j, width), nodePosition(slice.start, slots, j + 1, width), width));
  }
  // Every edge before any fill, so two stretches of the line meet without a seam.
  const drawn = [
    ...lines.map((path) => (
      <Path key={`edge${path}`} path={path} color={nightScene.routeEdge} style="stroke" strokeWidth={LINE + 4} strokeCap="round" />
    )),
    ...lines.map((path) => <Path key={`line${path}`} path={path} color={nightScene.route} style="stroke" strokeWidth={LINE} strokeCap="round" />),
  ];
  for (let j = slots - 1; j >= 0; j--) {
    const at = nodePosition(slice.start, slots, j, width);
    const tile = slice.tiles[j];
    if (tile === undefined) {
      // The end of a part: its stars, unlit until the part is completed.
      const earned = slice.completed && !slice.placed;
      drawn.push(
        <Group key="stars">
          {earned ? <Art image={art.available} {...at} side={SIZE.available} /> : <Locked art={art} {...at} />}
          <PartStars cx={at.cx} cy={at.cy} count={earned ? slice.stars : 0} lit={c.star} unlit={c.unlit} />
        </Group>,
      );
      continue;
    }
    const done = tile.status === 'done';
    const now = tile.status === 'next';
    if (tile.status === 'todo') {
      drawn.push(
        <Locked key={tile.nodeId} art={art} {...at}>
          <Art image={art.lock} {...at} side={SIZE.lock} />
        </Locked>,
      );
      continue;
    }
    const body = now ? 'current' : 'available';
    drawn.push(
      <Group key={tile.nodeId}>
        <Art image={now ? art.amberHalo : art.violetHalo} {...at} side={now ? SIZE.amberHalo : SIZE.violetHalo} />
        <Art image={art[body]} {...at} side={SIZE[body]} />
        <Group transform={[{ translateX: at.cx - ICON / 2 }, { translateY: at.cy - ICON / 2 }]}>
          <GroupIconShape name={slice.kind === 'review' ? 'clock' : slice.icon} color={c.ink} side={ICON} />
        </Group>
        {done ? <Art image={art.check} cx={at.cx + NODE / 2 - 6} cy={at.cy - NODE / 2 + 6} side={SIZE.check} /> : null}
      </Group>,
    );
  }
  return drawn;
}

interface CaminoSliceProps {
  slice: CaminoSlice;
  width: number;
  art: NodeArt;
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
export const CaminoSliceView = memo(function CaminoSliceView({ slice, width, art, animate, onStart, onOpenPart }: CaminoSliceProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const slots = slotsOf(slice);
  const height = sliceHeight(slots);
  const palette: Colors = { ink: colors.starlight, star: colors.star, unlit: colors.textMuted };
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
        <Group transform={[{ translateY: ABOVE }]}>
          {nodesOf(slice, width, art, palette)}
        </Group>
      </Canvas>
      {next !== null ? <CaminoLive cx={next.cx} cy={next.cy} width={width} height={height} animate={animate} /> : null}
      <ThemedText
        variant="speech"
        numberOfLines={2}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.title, { left: first.cx - NODE, top: first.cy + NODE / 2 + space.s3, color: colors.starlight }]}
      >
        {title}
      </ThemedText>
      {next !== null ? (
        <Pressable
          onPress={onStart}
          accessibilityRole="button"
          accessibilityLabel={
            slice.kind === 'review' ? t('camino.startReview') : t('camino.startStepOf', { step: nextIndex + 1, steps: slice.tiles.length })
          }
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

const styles = StyleSheet.create({
  title: { position: 'absolute', width: NODE * 2, textAlign: 'center' },
  placed: { position: 'absolute', left: space.s4, borderWidth: 1, borderRadius: 999, paddingHorizontal: space.s3, paddingVertical: space.s1 },
});
