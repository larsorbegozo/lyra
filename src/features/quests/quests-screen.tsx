import { useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useDatabase } from '@/features/startup/database-provider';
import { homeArt } from '@/ui/home-art';
import { NightHero } from '@/ui/night-hero';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { nightScene, screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { AchievementsPreview } from './achievements-preview';
import { Arrive } from '@/ui/arrive';
import { lyraMood, lyraVariant } from './lyra-line';
import { QuestCard } from './quest-card';
import type { QuestTier } from './quest-card';
import type { ShownQuest } from './quests-seen';
import { questTitle } from './titles';
import { useQuests } from './use-quests';

/** Where Lyra stands and her bubble, on the pack's grid. */
const LYRA = { center: 68, feet: 203 };
const BUBBLE = { art: homeArt.speech, x: 133, y: 72 };
const POSES = { notStarted: 'happy', underWay: 'happy', oneLeft: 'happy', allDone: 'celebrating' } as const;

/** The tiers of the day's quests, in the order `dailyQuests` gives them (easiest first). */
const TIERS_BY_PLACE: readonly QuestTier[] = ['easy', 'medium', 'hard'];

/** Today's quests as the screen lists them: the quest of the day first. */
const hardestFirst = (daily: readonly ShownQuest[]) =>
  daily.map((shown, index) => ({ ...shown, tier: TIERS_BY_PLACE[index] })).reverse();

/** Today's or this week's quests, with when the next ones come. */
function QuestSection({
  title,
  quests,
  renewal,
}: {
  title: string;
  quests: readonly (ShownQuest & { tier?: QuestTier })[];
  renewal: string;
}) {
  const { t } = useTranslation();
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <ThemedText variant="heading" accessibilityRole="header">
          {title}
        </ThemedText>
        <ThemedText variant="caption" color="textMuted">
          {renewal}
        </ThemedText>
      </View>
      {quests.map(({ quest, key, seen, tier }) => (
        <QuestCard
          key={key}
          metric={quest.metric}
          title={questTitle(t, quest)}
          progress={quest.progress}
          target={quest.target}
          completed={quest.completedOn !== null}
          tier={tier}
          seen={seen}
        />
      ))}
    </View>
  );
}

/** Misiones (design/DESIGN.md §14): Lyra saying how today stands, today's quests, this week's, and the closest achievements. */
export function QuestsScreen() {
  const { t } = useTranslation();
  const clearance = useTabBarClearance();
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll);
  const { db } = useDatabase();
  const loaded = useQuests(db);
  const mood = loaded.status === 'ready' ? lyraMood(loaded.data.daily.map(({ quest }) => quest)) : null;

  return (
    <View style={styles.screen}>
      <NightHero
        scene="misiones"
        ground={nightScene.flatSky}
        pose={mood === null ? 'happy' : POSES[mood]}
        line={mood !== null && loaded.status === 'ready' ? t(`quests.lyra.${mood}.${lyraVariant(loaded.data.date)}`) : t('tabs.quests')}
        lyra={LYRA}
        bubble={BUBBLE}
      />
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
              <QuestSection
                title={t('quests.today')}
                quests={hardestFirst(loaded.data.daily)}
                renewal={t('quests.newTomorrow')}
              />
            </Arrive>
            <Arrive index={1}>
              <QuestSection
                title={t('quests.week')}
                quests={loaded.data.weekly}
                renewal={t('quests.newMonday')}
              />
            </Arrive>
            <Arrive index={2}>
              <AchievementsPreview achievements={loaded.data.achievements} />
            </Arrive>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: nightScene.flatSky },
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
