import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Achievement } from '@/core/quests';
import { PressDown } from '@/ui/press-down';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { closestAchievements } from './achievement-order';
import { MedalGrid } from './medal-grid';

const SHOWN = 3;

/** Logros on Misiones (design/DESIGN.md §14): the three closest to done, and the way to all of them. */
export function AchievementsPreview({ achievements }: { achievements: readonly Achievement[] }) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const closest = closestAchievements(achievements, SHOWN);
  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <ThemedText variant="heading" accessibilityRole="header">
          {t('quests.achievements')}
        </ThemedText>
        <PressDown
          accessibilityRole="button"
          accessibilityLabel={t('quests.seeAll')}
          onPress={() => router.push('/achievements')}
          surfaceStyle={(pressed) => [
            styles.pill,
            {
              minHeight: size.touchMin,
              borderRadius: radius.pill,
              backgroundColor: pressed ? colors.surfaceSunken : colors.primarySoft,
            },
          ]}
        >
          <ThemedText variant="label" color="primaryText">
            {t('quests.seeAll')}
          </ThemedText>
        </PressDown>
      </View>
      {achievements.some(({ completedOn }) => completedOn === null) && (
        <ThemedText variant="caption" color="textMuted">
          {t('quests.closest')}
        </ThemedText>
      )}
      <MedalGrid achievements={closest} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.s3 },
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: space.s3,
  },
  pill: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.s5, paddingVertical: space.s2 },
});
