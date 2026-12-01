import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GroupIcon } from '@/ui/group-icon';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { categoryColorKeys, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { GroupTile } from './palabras';

/**
 * One group in Palabras (design/DESIGN.md §14, Learn): its name, its icon, a dot per part and, once a part is open, its
 * learned words out of all of them. A group with no open part has no fill and shows no number. Opens the group.
 */
export function GroupTileCard({ tile, square }: { tile: GroupTile; square: boolean }) {
  const { t } = useTranslation();
  const { colors, category, radius, size } = useTheme();
  const open = tile.parts.some(Boolean);
  // A color this version does not know reads as the plain one.
  const look = category[categoryColorKeys.find((key) => key === tile.color) ?? 'cocoa'];
  const ink = open ? 'onTile' : 'textMuted';
  const openParts = tile.parts.filter(Boolean).length;

  const label = [
    tile.title,
    open && t('words.tile.learnedLabel', { done: tile.learned, total: tile.total }),
    t('words.tile.parts', { open: openParts, count: tile.parts.length }),
    open && tile.due > 0 && t('words.tile.dueLabel', { count: tile.due }),
    !open && tile.openable && t('words.tile.openLabel'),
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <PressDown
      onPress={() => router.push({ pathname: '/group', params: { id: tile.id } })}
      accessibilityRole="button"
      accessibilityLabel={label}
      surfaceStyle={() => [
        styles.tile,
        square && styles.square,
        { borderRadius: radius.tile },
        open
          ? { backgroundColor: look.tile, borderColor: look.tile }
          : { backgroundColor: colors.surfaceSunken, borderColor: colors.border, borderStyle: 'dashed' },
      ]}
    >
      <ThemedText variant="bodyStrong" color={ink} numberOfLines={square ? 3 : undefined}>
        {tile.title}
      </ThemedText>
      <View style={styles.foot}>
        <GroupIcon name={tile.icon} color={open ? colors.onTile : look.fill} outline={!open} />
        <View style={styles.facts}>
          {open && tile.due > 0 && (
            <ThemedText variant="caption" color={ink} style={styles.right}>
              {t('words.tile.due', { count: tile.due })}
            </ThemedText>
          )}
          {open && (
            <ThemedText variant="label" color={ink} style={styles.right}>
              {t('words.tile.learned', { done: tile.learned, total: tile.total })}
            </ThemedText>
          )}
          {!open && tile.openable && (
            <View style={styles.openMark}>
              <Icon name="key" color={colors.textMuted} size={size.iconXs} />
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
