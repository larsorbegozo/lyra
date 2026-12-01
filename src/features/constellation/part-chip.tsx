import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GroupIcon } from '@/ui/group-icon';
import { categoryKeyOf, size, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { SkyPart } from './parts-sky';

/**
 * Which part a constellation is of: the group's icon and name in its tile color, then the part's number (design/DESIGN.md
 * §14, Home). On Home and on the results, in place of a caption.
 */
export function PartChip({ part }: { part: SkyPart }) {
  const { t } = useTranslation();
  const { colors, category, radius } = useTheme();
  const look = category[categoryKeyOf(part.groupColor)];
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.chip, { backgroundColor: look.tile, borderRadius: radius.pill }]}
    >
      <GroupIcon name={part.groupIcon} color={colors.onTile} size={size.iconSm} />
      <ThemedText variant="label" color="onTile" numberOfLines={1} style={styles.title}>
        {part.groupTitle}
      </ThemedText>
      <ThemedText variant="label" color="onTile">
        {t('group.partShort', { part: part.number })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.s2,
    maxWidth: '100%',
    paddingVertical: space.s1,
    paddingHorizontal: space.s3,
  },
  title: { flexShrink: 1 },
});
