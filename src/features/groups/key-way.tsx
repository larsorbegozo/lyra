import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { radius, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { KeyProgress } from './key-progress';
import type { NextKey } from './key-list';

/**
 * What the key list says while there is nothing to open (design/DESIGN.md §9, "Why a key has not come"): the rule for
 * earning a key, then every open part on its way to one, the closest first, each opening its group.
 */
export function KeyWay({ parts }: { parts: readonly NextKey[] }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={styles.way}>
      <ThemedText variant="heading" accessibilityRole="header">
        {t('keys.wayTitle')}
      </ThemedText>
      <ThemedText variant="body" color="textMuted">
        {t('keys.wayIntro')}
      </ThemedText>
      {parts.map((part) => (
        <Pressable
          key={part.partId}
          accessibilityRole="button"
          accessibilityLabel={t('keys.wayOpen', {
            group: part.groupTitle,
            part: part.number,
          })}
          onPress={() =>
            router.push({
              pathname: '/group',
              params: { id: part.groupId, part: part.partId },
            })
          }
          style={[styles.part, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <ThemedText variant="bodyStrong">
            {t('keys.wayPart', { group: part.groupTitle, part: part.number })}
          </ThemedText>
          <KeyProgress progress={part} rule={false} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  way: { gap: space.s3 },
  part: {
    gap: space.s2,
    padding: space.s4,
    borderWidth: 1,
    borderRadius: radius.lg,
    minHeight: 48,
  },
});
