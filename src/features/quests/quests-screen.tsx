import { useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Quest } from '@/core/quests';
import { useDatabase } from '@/features/startup/database-provider';
import { formatDay, parseLocalDate } from '@/features/vocabulary/format-date';
import { ScreenHeader } from '@/ui/screen-header';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { QuestCard } from './quest-card';
import { useQuests } from './use-quests';

function SectionTitle({ children }: { children: string }) {
  return (
    <ThemedText variant="heading" accessibilityRole="header">
      {children}
    </ThemedText>
  );
}

/** Today's or this week's quests, with when the next ones come. */
function QuestSection({ title, quests, renewal }: { title: string; quests: Quest[]; renewal: string }) {
  const { t } = useTranslation();
  return (
    <View style={styles.section}>
      <SectionTitle>{title}</SectionTitle>
      {quests.map((quest) => (
        <QuestCard
          key={quest.id}
          metric={quest.metric}
          title={t(`quests.title.${quest.metric}`, { count: quest.target })}
          progress={quest.progress}
          target={quest.target}
          done={quest.completedOn === null ? null : t('quests.done')}
        />
      ))}
      <ThemedText variant="caption" color="textMuted">
        {renewal}
      </ThemedText>
    </View>
  );
}

/** Misiones (design/DESIGN.md §14): today's quests, this week's, and every achievement. */
export function QuestsScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll);
  const { db } = useDatabase();
  const loaded = useQuests(db);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={t('tabs.quests')} />
      <ScrollView ref={scroll} contentContainerStyle={[styles.content, { paddingBottom: clearance }]}>
        {loaded.status === 'loading' && (
          <ThemedText variant="body" color="textMuted">
            {t('quests.loading')}
          </ThemedText>
        )}
        {loaded.status === 'failed' && <ThemedText variant="body">{t('quests.failed')}</ThemedText>}
        {loaded.status === 'ready' && (
          <>
            <QuestSection title={t('quests.today')} quests={loaded.data.daily} renewal={t('quests.newTomorrow')} />
            <QuestSection title={t('quests.week')} quests={loaded.data.weekly} renewal={t('quests.newMonday')} />
            <View style={styles.section}>
              <SectionTitle>{t('quests.achievements')}</SectionTitle>
              {loaded.data.achievements.map((achievement) => (
                <QuestCard
                  key={achievement.id}
                  metric={achievement.metric}
                  title={t(`quests.achievement.${achievement.metric}`, { count: achievement.target })}
                  progress={achievement.progress}
                  target={achievement.target}
                  done={
                    achievement.completedOn === null
                      ? null
                      : t('quests.earned', {
                          date: formatDay(i18n.language, parseLocalDate(achievement.completedOn)),
                        })
                  }
                />
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s7, paddingHorizontal: screenGutter, paddingTop: space.s4 },
  section: { gap: space.s3 },
});
