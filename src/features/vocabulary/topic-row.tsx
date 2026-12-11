import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GroupIcon } from '@/ui/group-icon';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { ProgressBar } from '@/ui/progress-bar';
import { categoryKeyOf, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { openingParams } from '../groups/group-opening';
import { bandProgress } from './palabras';
import type { GroupTile } from './palabras';

/**
 * One topic on Palabras (design/REDESIGN-2026-12.md): its icon on the color of its group, its name and how many words it
 * has, how much of it is learned, and a chevron. The whole row opens the group; a screen reader hears it as one button.
 */
export function TopicRow({ tile }: { tile: GroupTile }) {
  const { t, i18n } = useTranslation();
  const { colors, category, radius, size } = useTheme();
  const key = categoryKeyOf(tile.color);
  const { share } = bandProgress(tile.learned, tile.total);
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
      surfaceStyle={() => [
        styles.row,
        { minHeight: size.groupCardMin, borderRadius: radius.xl, backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={[styles.tile, { width: size.topicTile, height: size.topicTile, borderRadius: radius.lg, backgroundColor: category[key].fill }]}>
        <GroupIcon name={tile.icon} color={colors.onTile} />
      </View>
      <View style={styles.words}>
        <ThemedText variant="bodyStrong" numberOfLines={2}>
          {tile.title}
        </ThemedText>
        <ThemedText variant="label" color="primaryText">
          {words}
        </ThemedText>
      </View>
      <View style={[styles.progress, { width: size.topicProgress }]}>
        <ThemedText variant="label" color="textMuted" style={styles.percent}>
          {percent}
        </ThemedText>
        {/* The bar fills its parent's height, so it gets a row of its own as tall as it should be. */}
        <View style={[styles.bar, { height: size.progressBarHeight }]}>
          <ProgressBar progress={share} tone={key} accessibilityLabel={percent} />
        </View>
      </View>
      <Icon name="chevronRight" color={colors.textMuted} size={size.iconMd} />
    </PressDown>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3, padding: space.s3, borderWidth: 1 },
  tile: { alignItems: 'center', justifyContent: 'center' },
  words: { flex: 1, gap: space.s1 },
  progress: { gap: space.s1 },
  percent: { textAlign: 'right' },
  bar: { flexDirection: 'row' },
});
