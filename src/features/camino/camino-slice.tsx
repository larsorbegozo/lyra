import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { pointedStar } from '@/ui/pointed-star';
import { categoryKeyOf, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { slotsOf } from './camino-model';
import type { CaminoSlice } from './camino-model';
import { CaminoLive } from './camino-live';
import { ABOVE, BELOW, HALF_D, HALF_W, LIFT, NEXT_THICK, giftFaces, shade, sliceHeight, slabFaces, tileFaces, tilePosition } from './iso-geometry';

interface Colors {
  fill: string;
  idle: string;
  next: string;
  star: string;
  closedGift: string;
  bow: string;
  review: string;
}

/** Fades a slice the further it is past the learner's next step, so the road ahead looks unwalked. */
const fadeOf = (ahead: number): number => Math.max(0.35, 1 - ahead * 0.1);

function Tree({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Path path="M0 -34 L-14 4 L14 4 Z" color={color} />
      <Path path="M-2 4 H2 V14 H-2 Z" color={shade(color, 0.5)} />
    </Group>
  );
}

// Skia draws in its own React tree, so the theme is not available inside it: colors come in as props.
function Gift({ cx, cy, box, bow }: { cx: number; cy: number; box: string; bow: string }) {
  const faces = giftFaces(cx, cy);
  return (
    <Group>
      <Path path={faces.left} color={shade(box, 0.8)} />
      <Path path={faces.right} color={shade(box, 0.62)} />
      <Path path={faces.top} color={box} />
      <Circle cx={cx} cy={cy - 16} r={3.2} color={bow} />
    </Group>
  );
}

const STAR = pointedStar(5, 7, 3);
const MARK = pointedStar(4, 8, 2.8);

function Stars({ cx, cy, count, lit, unlit }: { cx: number; cy: number; count: number; lit: string; unlit: string }) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <Group key={i} transform={[{ translateX: cx + (i - 1) * 17 }, { translateY: cy }]}>
          <Path path={STAR} color={i < count ? lit : unlit} />
        </Group>
      ))}
    </>
  );
}

function tilesOf(slice: CaminoSlice, width: number, c: Colors) {
  const slots = slotsOf(slice);
  const drawn = [];
  for (let j = slots - 1; j >= 0; j--) {
    const { cx, cy: baseY } = tilePosition(slice.start, slots, j, width);
    const tile = slice.tiles[j];
    if (tile === undefined) {
      // The gift after a part's steps: open (gold) once the part is completed, closed until then.
      const box = slice.completed ? c.star : c.closedGift;
      drawn.push(
        <Group key="gift">
          <Gift cx={cx} cy={baseY} box={box} bow={c.bow} />
          {slice.completed && !slice.placed ? <Stars cx={cx} cy={baseY - 46} count={slice.stars} lit={c.star} unlit={c.idle} /> : null}
        </Group>,
      );
      continue;
    }
    const lit = tile.status === 'done';
    const now = tile.status === 'next';
    const base = lit ? (slice.kind === 'review' ? c.review : c.fill) : c.idle;
    const cy = now ? baseY - LIFT : baseY;
    const thick = now ? NEXT_THICK : lit ? 10 : 8;
    const faces = (slice.kind === 'review' ? slabFaces : tileFaces)(cx, cy, thick);
    drawn.push(
      <Group key={tile.nodeId}>
        <Path path={faces.left} color={shade(base, 0.78)} />
        <Path path={faces.right} color={shade(base, 0.6)} />
        <Path path={faces.top} color={now ? c.next : base} />
        {lit ? (
          <Group transform={[{ translateX: cx }, { translateY: cy }]}>
            <Path path={MARK} color={shade(base, 0.5)} />
          </Group>
        ) : null}
      </Group>,
    );
  }
  return drawn;
}

interface CaminoSliceProps {
  slice: CaminoSlice;
  width: number;
  /** Whether the pin, the pulse and the sparkles move (not with reduce motion). */
  animate: boolean;
  onStart: () => void;
}

/**
 * One part of the path, or one review node: a canvas drawn once. The list virtualizes them, so scrolling moves finished
 * pictures. What moves (the pin on the next step) is a second, small canvas, only in the slice that has the next step.
 */
export const CaminoSliceView = memo(function CaminoSliceView({ slice, width, animate, onStart }: CaminoSliceProps) {
  const { t } = useTranslation();
  const { colors, category } = useTheme();
  const slots = slotsOf(slice);
  const height = sliceHeight(slots);
  const fill = category[categoryKeyOf(slice.color)].fill;
  const palette: Colors = {
    fill,
    idle: colors.border,
    next: colors.primary,
    star: colors.star,
    closedGift: colors.textMuted,
    bow: colors.primary,
    review: colors.primaryText,
  };
  const nextIndex = slice.tiles.findIndex((tile) => tile.status === 'next');
  const next = slice.hasNext ? tilePosition(slice.start, slots, nextIndex, width) : null;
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
  return (
    <View style={{ height }} accessible={!slice.hasNext} accessibilityLabel={label}>
      <Canvas style={{ position: 'absolute', top: -ABOVE, left: 0, width, height: height + ABOVE + BELOW }} pointerEvents="none">
        <Group transform={[{ translateY: ABOVE }]} opacity={fadeOf(slice.ahead)}>
          {slice.kind === 'part' ? (
            <>
              <Tree x={24} y={height * 0.35} color={shade(fill, 0.55)} />
              <Tree x={width - 28} y={height * 0.7} color={shade(fill, 0.45)} />
            </>
          ) : null}
          {tilesOf(slice, width, palette)}
        </Group>
      </Canvas>
      {next !== null ? <CaminoLive slots={slots} start={slice.start} nextIndex={nextIndex} width={width} height={height} animate={animate} hasGift={slice.kind === 'part'} /> : null}
      {next !== null ? (
        <Pressable
          onPress={onStart}
          accessibilityRole="button"
          accessibilityLabel={t('camino.startStep')}
          style={{ position: 'absolute', left: next.cx - HALF_W, top: Math.max(0, next.cy - LIFT - HALF_D - 4), width: HALF_W * 2, height: 48 }}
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
  placed: { position: 'absolute', left: space.s4, borderWidth: 1, borderRadius: 999, paddingHorizontal: space.s3, paddingVertical: space.s1 },
});
