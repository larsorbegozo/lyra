import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GroupIcon } from '@/ui/group-icon';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { categoryKeyOf, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { GroupTile } from './palabras';

/**
 * One group in Palabras (design/DESIGN.md §14, Learn): its name, its icon, a dot per part and, once started, its
 * learned words out of all of them. A group not started has no fill and shows no number. Opens the group.
 */
export function GroupTileCard({ tile, square }: { tile: GroupTile; square: boolean }) {
  const { t } = useTranslation();
  const { colors, category, radius, size } = useTheme();
  const { started } = tile;
  const look = category[categoryKeyOf(tile.color)];
  const ink = started ? 'onTile' : 'textMuted';
  const openParts = tile.parts.filter(Boolean).length;
  const canOpenFirst = openParts === 0 && tile.openable;

  const label = [
    tile.title,
    started && t('words.tile.learnedLabel', { done: tile.learned, total: tile.total }),
    t('words.tile.parts', { open: openParts, count: tile.parts.length }),
    started && tile.due > 0 && t('words.tile.dueLabel', { count: tile.due }),
    canOpenFirst && t('words.tile.openLabel'),
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <PressDown
      onPress={() =>
        router.push({
          pathname: '/group',
          // Its looks go along, so its screen slides in already looking like itself.
          params: { id: tile.id, title: tile.title, color: tile.color ?? '', icon: tile.icon ?? '', started: started ? '1' : '', parts: tile.parts.length },
        })
      }
      accessibilityRole="button"
      accessibilityLabel={label}
      surfaceStyle={() => [
        styles.tile,
        square && styles.square,
        { borderRadius: radius.tile },
        started
          ? { backgroundColor: look.tile, borderColor: look.tile }
          : { backgroundColor: colors.surfaceSunken, borderColor: colors.border, borderStyle: 'dashed' },
      ]}
    >
      <ThemedText variant="bodyStrong" color={ink} numberOfLines={square ? 3 : undefined}>
        {tile.title}
      </ThemedText>
      <View style={styles.foot}>
        <GroupIcon name={tile.icon} color={started ? colors.onTile : look.fill} outline={!started} />
        <View style={styles.facts}>
          {started && tile.due > 0 && (
            <ThemedText variant="caption" color={ink} style={styles.right}>
              {t('words.tile.due', { count: tile.due })}
            </ThemedText>
          )}
          {started && (
            <ThemedText variant="label" color={ink} style={styles.right}>
              {t('words.tile.learned', { done: tile.learned, total: tile.total })}
            </ThemedText>
          )}
          {canOpenFirst && (
            <View style={styles.openMark}>
              <Icon name="key" color={colors[ink]} size={size.iconXs} />
              <ThemedText variant="label" color={ink}>
                {t('words.tile.open')}
              </ThemedText>
            </View>
          )}
          <View style={styles.dots}>
            {tile.parts.map((isOpen, index) => (
              <View
                key={index}
                style={[
                  styles.dot,
                  {
                    width: size.partDot,
                    height: size.partDot,
                    borderRadius: radius.pill,
                    borderColor: colors[ink],
                    backgroundColor: isOpen ? colors[ink] : undefined,
                  },
                ]}
              />
            ))}
          </View>
        </View>
      </View>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  tile: { justifyContent: 'space-between', gap: space.s3, padding: space.s3, borderWidth: 1.5 },
  square: { aspectRatio: 1 },
  foot: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.s2 },
  facts: { flexShrink: 1, alignItems: 'flex-end', gap: space.s1 },
  right: { textAlign: 'right' },
  openMark: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  dots: { flexDirection: 'row', gap: space.s1 },
  dot: { borderWidth: 1.5 },
});
