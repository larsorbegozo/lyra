import { router } from 'expo-router';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ArtBackdrop } from '@/ui/art-backdrop';
import { GroupIcon } from '@/ui/group-icon';
import { GRID_WIDTH, artSize, homeArt } from '@/ui/home-art';
import { PixelMeter } from '@/ui/pixel-meter';
import { PressDown } from '@/ui/press-down';
import { nightScene, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { openingParams } from '../groups/group-opening';
import { learnedShare } from './palabras';
import type { GroupTile } from './palabras';

/** Sizes on the pack's grid (assets/Lyra-Palabras/layout/screen.json). */
const ROW_HEIGHT = 68;
const ICON = 40;
const METER_WIDTH = 104;

/**
 * One topic on Palabras (design/DESIGN.md §14, Learn): its pixel icon on a colored tile, its name and how many words it
 * has, how much of it is learned, and a chevron, on the pack's row art. The tile colors take turns down the list. The
 * whole row opens the group; a screen reader hears it as one button.
 */
export function TopicRow({ tile, index }: { tile: GroupTile; index: number }) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const scale = useWindowDimensions().width / GRID_WIDTH;
  const { wordsRow, wordsTiles, wordsChevron, track } = homeArt;
  const back = wordsTiles[index % wordsTiles.length];
  const share = learnedShare(tile.learned, tile.total);
  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent' }).format(share);
  const words = t('words.total', { count: tile.total });

  return (
    <PressDown
      onPress={() =>
        router.push({
          pathname: '/group',
          // Its looks go along, so its screen slides in already looking like itself.
          params: { id: tile.id, ...openingParams({ ...tile, parts: tile.parts.length }) },
        })
      }
      accessibilityRole="button"
      accessibilityLabel={t('words.topicLabel', { title: tile.title, words, percent })}
      surfaceStyle={() => null}
    >
      <ArtBackdrop source={wordsRow.source} style={{ minHeight: ROW_HEIGHT * scale }} contentStyle={styles.row}>
        <View style={[styles.tile, artSize(back, scale)]}>
          <Image source={back.source} style={[StyleSheet.absoluteFill, artSize(back, scale)]} />
          <GroupIcon name={tile.icon} color={colors.onTile} size={ICON * scale} />
        </View>
        <View style={styles.words}>
          {/* One line, so every row is the same height: a long name shrinks a little, a longer one is cut. */}
          <ThemedText variant="panelTitle" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
            {tile.title}
          </ThemedText>
          <ThemedText variant="speech" style={styles.count}>
            {words}
          </ThemedText>
        </View>
        <View style={[styles.progress, { width: METER_WIDTH * scale }]}>
          <ThemedText variant="speech" style={styles.percent}>
            {percent}
          </ThemedText>
          <PixelMeter fraction={share} scale={(METER_WIDTH * scale) / track.width} />
        </View>
        <Image source={wordsChevron.source} style={artSize(wordsChevron, scale)} />
      </ArtBackdrop>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s4, paddingVertical: space.s2 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, gap: space.s1 },
  count: { color: nightScene.topicCount },
  progress: { gap: space.s1, alignItems: 'flex-end' },
  percent: { color: nightScene.panelCount },
});
