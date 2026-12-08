import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { categoryKeyOf, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { openingParams } from '../groups/group-opening';
import { GroupBlob } from './group-blob';
import { GroupGold, GroupShine } from './group-gold';
import type { GroupTile } from './palabras';

/**
 * One group on Palabras' path (design/DESIGN.md §14, Learn): its blob, its name and, once started, its learned words out
 * of all of them and how many wait for review, then a pill per part. A group not started is muted and shows no number.
 * The whole card opens the group; a screen reader hears it as one button.
 */
export function GroupCard({ tile }: { tile: GroupTile }) {
  const { t } = useTranslation();
  const { colors, category, radius, size, elevation } = useTheme();
  const { started, complete } = tile;
  const look = category[categoryKeyOf(tile.color)];
  const openParts = tile.parts.filter(Boolean).length;
  const canOpenFirst = openParts === 0 && tile.openable;
  const canOpenMore = openParts > 0 && tile.openable;

  const label = [
    tile.title,
    started && t('words.tile.learnedLabel', { done: tile.learned, total: tile.total }),
    t('words.tile.parts', { open: openParts, count: tile.parts.length }),
    started && tile.due > 0 && t('words.tile.dueLabel', { count: tile.due }),
    canOpenFirst && t('words.tile.openLabel'),
    canOpenMore && t('words.tile.openMoreLabel'),
  ]
    .filter(Boolean)
    .join('. ');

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
      accessibilityLabel={label}
      surfaceStyle={() => [
        styles.card,
        { minHeight: size.groupCardMin, borderRadius: radius.xl, backgroundColor: colors.surface },
        elevation[1],
      ]}
    >
      {complete && <GroupGold corner={radius.xl} />}
      <GroupBlob color={tile.color} icon={tile.icon} started={started} lit={!complete} corner={radius.xl} />
      <View style={styles.words}>
        <ThemedText variant="bodyStrong" color={started ? 'text' : 'textMuted'}>
          {tile.title}
        </ThemedText>
        {started && (
          <ThemedText variant="label" color="textMuted">
            {t('words.tile.learned', { done: tile.learned, total: tile.total })}
          </ThemedText>
        )}
        {started && tile.due > 0 && (
          <ThemedText variant="caption" color="textMuted">
            {t('words.tile.due', { count: tile.due })}
          </ThemedText>
        )}
        {canOpenFirst && (
          <View style={styles.openMark}>
            <Icon name="key" color={colors.textMuted} size={size.iconXs} />
            <ThemedText variant="label" color="textMuted">
              {t('words.tile.open')}
            </ThemedText>
          </View>
        )}
      </View>
      <View style={styles.pills}>
        {canOpenMore && (
          <View
            style={[
              styles.keyMark,
              { width: size.iconMd, height: size.iconMd, borderRadius: radius.pill, backgroundColor: colors.onTile },
            ]}
          >
            <Icon name="key" color={colors.star} size={size.iconXs} />
          </View>
        )}
        {tile.parts.map((isOpen, index) => (
          <View
            key={index}
            style={{
              width: size.partPillWidth,
              height: size.partPillHeight,
              borderRadius: radius.pill,
              backgroundColor: complete ? colors.onTile : isOpen ? look.fill : colors.border,
            }}
          />
        ))}
      </View>
      {complete && <GroupShine corner={radius.xl} blobWidth={size.groupBlob} />}
    </PressDown>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center' },
  words: { flex: 1, gap: space.s1, paddingVertical: space.s3, paddingHorizontal: space.s3 },
  openMark: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  pills: { flexDirection: 'row', alignItems: 'center', gap: space.s1, paddingRight: space.s4 },
  keyMark: { alignItems: 'center', justifyContent: 'center', marginRight: space.s1 },
});
