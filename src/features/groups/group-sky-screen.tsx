import { Canvas, Circle, Path } from '@shopify/react-native-skia';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { clusterLines, layoutClusters } from '@/core/constellation';
import { useWordClips } from '@/features/audio/use-word-clips';
import { useDatabase } from '@/features/startup/database-provider';
import { AudioButton } from '@/ui/audio-button';
import { NightScreen } from '@/ui/night-screen';
import { PressDown } from '@/ui/press-down';
import { ScreenHeader } from '@/ui/screen-header';
import { StarMark, starColorsOf } from '@/ui/star-mark';
import { screenGutter, space, stackedFontScale, textStyles, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useFocusLoad } from '../data-loading/use-focus-load';
import { knownWordIds } from '../vocabulary/word-entries';
import type { WordEntry } from '../vocabulary/word-entries';
import { shownTerm, shownTranslation } from '../vocabulary/word-text';
import { loadGroup } from './load-group';
import type { GroupPart } from './load-group';

/** A word of the term longer than this would be split in a quarter of the screen. */
const LONG_WORD = 10;
/** Above this system font scale even three columns split words. */
const TWO_COLUMN_FONT_SCALE = 2;
/** Room for the star above its name. */
const STAR_AREA = 56;
/** The room between two small constellations. */
const CLUSTER_GAP = space.s6;
/** Above the first row, so the glow of its stars is not cut by the edge of the canvas. */
const HEADROOM = 16;
/** A term takes up to two lines. */
const NAME_LINES = 2;
const STAR_SCALE = 1.5;
const RING_RADIUS = 20;
const LINE_OPACITY = 0.28;

/** How many columns keep every term whole. */
export function skyColumns(terms: readonly string[], fontScale: number): number {
  if (fontScale > TWO_COLUMN_FONT_SCALE) return 2;
  const long = terms.some((term) => term.split(' ').some((word) => word.length > LONG_WORD));
  return long || fontScale >= stackedFontScale ? 3 : 4;
}

/**
 * A part's constellations full screen (design/DESIGN.md §9, "Inside a group, redesigned"): the preview's small
 * constellations one under the other, each star with its word. Pressing a star shows the word; pressing that card opens its detail. A night screen.
 */
export function GroupSkyScreen() {
  return (
    <NightScreen seed="group-sky">
      <SkyContent />
    </NightScreen>
  );
}

function SkyContent() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const { id, part: partId } = useLocalSearchParams<{ id: string; part: string }>();
  const [chosen, setChosen] = useState<string | null>(null);
  const load = useCallback(() => loadGroup(db, id, new Date()), [db, id]);
  const loaded = useFocusLoad(load, 'The group');
  const group = loaded.status === 'ready' ? loaded.data : null;
  const index = group?.parts.findIndex((part) => part.id === partId) ?? -1;
  const part = group?.parts[index];
  const entry = part?.entries.find((candidate) => candidate.word.id === chosen);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScreenHeader
        title={group !== null && part !== undefined ? group.title : undefined}
        subtitle={group !== null && part !== undefined ? t('group.partShort', { part: index + 1 }) : undefined}
        closeLabel={t('group.back')}
        onClose={() => router.back()}
      />
      <ScrollView contentContainerStyle={styles.content}>
        {loaded.status === 'failed' && <ThemedText variant="body">{t('group.failed')}</ThemedText>}
        {loaded.status === 'ready' && part === undefined && <ThemedText variant="body">{t('group.missing')}</ThemedText>}
        {part !== undefined && <Rows part={part} chosen={chosen} onChoose={setChosen} />}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + space.s3 }]}>
        {entry !== undefined && <ChosenWord entry={entry} />}
      </View>
    </View>
  );
}

interface RowsProps {
  /** An open part: a closed one names no word, so it has no full screen. */
  part: GroupPart;
  chosen: string | null;
  onChoose: (wordId: string) => void;
}

/** One canvas for every star and line, with a button over each star and its name. */
function Rows({ part, chosen, onChoose }: RowsProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const terms = part.entries.map(({ word }) => shownTerm(word));
  const columns = skyColumns(terms, fontScale);
  const rowHeight = STAR_AREA + NAME_LINES * (textStyles.label.lineHeight ?? 20) * fontScale + space.s2;
  // Worked out again only when the part, the width or the text size changes, not when a star is pressed.
  const { points, height, lines } = useMemo(() => {
    const laid = layoutClusters(
      part.entries.map(({ word }) => word.id),
      { width, columns, rowHeight, starArea: STAR_AREA, gap: CLUSTER_GAP },
    );
    const at = new Map(laid.clusters.flat().map((star) => [star.id, { x: star.x, y: HEADROOM + star.y }]));
    const path = clusterLines(laid.clusters, knownWordIds(part.entries))
      .map(([from, to]) => {
        const [a, b] = [at.get(from), at.get(to)];
        return a === undefined || b === undefined ? '' : `M${a.x} ${a.y} L${b.x} ${b.y}`;
      })
      .join(' ');
    return { points: at, height: laid.height, lines: path };
  }, [part.entries, width, columns, rowHeight]);
  const starColors = starColorsOf(colors);
  const cell = width / columns;
  const ringed = chosen === null ? undefined : points.get(chosen);

  return (
    <View testID="sky-rows" style={{ height: HEADROOM + height }} onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && (
        <>
          <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
            {lines !== '' && (
              <Path path={lines} color={starColors.line} style="stroke" strokeWidth={1} opacity={LINE_OPACITY} />
            )}
            {part.stars.map((star) => (
              <StarMark key={star.id} {...points.get(star.id)!} look={star} colors={starColors} scale={STAR_SCALE} />
            ))}
            {ringed !== undefined && (
              <Circle cx={ringed.x} cy={ringed.y} r={RING_RADIUS} color={starColors.line} style="stroke" strokeWidth={1.5} />
            )}
          </Canvas>
          {part.entries.map(({ word, state }) => {
            const { x, y } = points.get(word.id)!;
            return (
              <Pressable
                key={word.id}
                accessibilityRole="button"
                accessibilityLabel={t('group.skyStar', { term: shownTerm(word), state: t(`wordState.${state}`) })}
                accessibilityState={{ selected: word.id === chosen }}
                onPress={() => onChoose(word.id)}
                style={[styles.cell, { left: Math.min(Math.max(x - cell / 2, 0), width - cell), top: y - STAR_AREA / 2, width: cell, height: rowHeight }]}
              >
                <ThemedText
                  variant="label"
                  color={state === 'new' ? 'textMuted' : 'text'}
                  numberOfLines={NAME_LINES}
                  style={styles.centered}
                >
                  {shownTerm(word)}
                </ThemedText>
              </Pressable>
            );
          })}
        </>
      )}
    </View>
  );
}

/** The word of the star pressed: its meaning and audio, and the way to its detail. */
function ChosenWord({ entry: { word } }: { entry: WordEntry }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const audio = useWordClips().clipFor(word.packId, word.audio);
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radius.lg }]}>
      <PressDown
        style={styles.detail}
        accessibilityRole="button"
        accessibilityLabel={`${shownTerm(word)}, ${shownTranslation(word)}`}
        accessibilityHint={t('group.skyDetail')}
        onPress={() => router.push({ pathname: '/words/[id]', params: { id: word.id } })}
        surfaceStyle={() => styles.words}
      >
        <ThemedText variant="heading">{shownTerm(word)}</ThemedText>
        <ThemedText variant="body" color="textMuted">
          {shownTranslation(word)}
        </ThemedText>
      </PressDown>
      {audio !== null && (
        <AudioButton
          onPlay={audio.onPlay}
          playing={audio.playing}
          accessibilityLabel={t('audio.listenTo', { text: shownTerm(word) })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { paddingHorizontal: screenGutter, paddingBottom: space.s4 },
  footer: { paddingHorizontal: screenGutter },
  cell: { position: 'absolute', paddingTop: STAR_AREA, paddingHorizontal: space.s1 },
  centered: { textAlign: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: space.s3, padding: space.s4 },
  detail: { flex: 1 },
  words: { gap: space.s1 },
});
