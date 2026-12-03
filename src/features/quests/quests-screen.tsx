import { useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDatabase } from '@/features/startup/database-provider';
import { formatDay, parseLocalDate } from '@/features/vocabulary/format-date';
import { ScreenHeader } from '@/ui/screen-header';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { LyraCard } from './lyra-card';
import { Arrive } from './arrive';
import { QuestCard } from './quest-card';
import type { QuestTier } from './quest-card';
import type { ShownQuest } from './quests-seen';
import { achievementTitle, questTitle } from './titles';
import { useQuests } from './use-quests';

function SectionTitle({ children }: { children: string }) {
  return (
    <ThemedText variant="heading" accessibilityRole="header">
      {children}
    </ThemedText>
  );
}

/** The tiers of the day's quests, in the order `dailyQuests` gives them (easiest first). */
const TIERS_BY_PLACE: readonly QuestTier[] = ['easy', 'medium', 'hard'];

/** Today's quests as the screen lists them: the quest of the day first. */
const hardestFirst = (daily: readonly ShownQuest[]) =>
  daily.map((shown, index) => ({ ...shown, tier: TIERS_BY_PLACE[index] })).reverse();

/** Today's or this week's quests, with when the next ones come. */
function QuestSection({
  title,
  quests,
  seen,
  renewal,
}: {
  title: string;
  quests: readonly (ShownQuest & { tier?: QuestTier })[];
  seen: Record<string, number>;
  renewal: string;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <SectionTitle>{title}</SectionTitle>
        <ThemedText variant="caption" color="textMuted">
          {renewal}
        </ThemedText>
      </View>
      {quests.map(({ quest, key, tier }) => (
        <QuestCard
          key={key}
          metric={quest.metric}
          title={questTitle(t, quest)}
          progress={quest.progress}
          target={quest.target}
          done={quest.completedOn === null ? null : t('quests.done')}
          tier={tier}
          seen={seen[key] ?? 0}
        />
      ))}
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
            <Arrive index={0}>
              <LyraCard
                key={loaded.data.date}
                daily={loaded.data.daily.map(({ quest }) => quest)}
                date={loaded.data.date}
                celebrated={loaded.data.daily.every(({ quest, key }) => (loaded.data.seen[key] ?? 0) >= quest.target)}
              />
            </Arrive>
            <Arrive index={1}>
              <QuestSection
                title={t('quests.today')}
                quests={hardestFirst(loaded.data.daily)}
                seen={loaded.data.seen}
                renewal={t('quests.newTomorrow')}
              />
            </Arrive>
            <Arrive index={2}>
              <QuestSection
                title={t('quests.week')}
                quests={loaded.data.weekly}
                seen={loaded.data.seen}
                renewal={t('quests.newMonday')}
              />
            </Arrive>
            <Arrive index={3}>
              <View style={styles.section}>
                <SectionTitle>{t('quests.achievements')}</SectionTitle>
                {loaded.data.achievements.map((achievement) => (
                  <QuestCard
                    key={achievement.id}
                    metric={achievement.metric}
                    title={achievementTitle(t, achievement)}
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
            </Arrive>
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
  sectionHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: space.s3,
  },
});
