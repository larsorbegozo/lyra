import { useScrollToTop } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useDatabase } from '@/features/startup/database-provider';
import { Arrive } from '@/ui/arrive';
import { homeArt } from '@/ui/home-art';
import { NightHero } from '@/ui/night-hero';
import { PixelPanel } from '@/ui/pixel-panel';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { nightScene, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { AchievementsTab } from './achievements-tab';
import { lyraMood, lyraVariant } from './lyra-line';
import { MedalsHeader } from './medals-header';
import { useMedalMotion } from './use-medal-motion';
import { QuestBoard } from './quest-board';
import { QuestCard } from './quest-card';
import { QUEST_TABS, QuestTabs } from './quest-tabs';
import type { QuestTab } from './quest-tabs';
import { questTitle } from './titles';
import { useQuests } from './use-quests';
import type { Quests } from './use-quests';

/** Where Lyra lies and her bubble, on the pack's grid. */
const LYRA = { center: 96, feet: 196 };
// A little narrower than Inicio's, so it stops short of the constellation.
const BUBBLE = { art: { ...homeArt.speech, width: 172 }, x: 144, y: 66 };

function TabContent({ tab, quests, animate }: { tab: QuestTab; quests: Quests; animate: boolean }) {
  const { t } = useTranslation();
  if (tab === 'achievements') return <AchievementsTab achievements={quests.achievements} animate={animate} />;
  const daily = tab === 'daily';
  const list = daily ? quests.daily : quests.weekly;
  return (
    <QuestBoard
      title={t(daily ? 'quests.dailyProgress' : 'quests.weeklyProgress')}
      done={list.filter(({ quest }) => quest.completedOn !== null).length}
      total={list.length}
      renewal={t(daily ? 'quests.newTomorrow' : 'quests.newMonday')}
    >
      {list.map(({ quest, key, seen }) => (
        <QuestCard
          key={key}
          seen={seen}
          metric={quest.metric}
          title={questTitle(t, quest)}
          progress={quest.progress}
          target={quest.target}
          completed={quest.completedOn !== null}
        />
      ))}
    </QuestBoard>
  );
}

/** Misiones (design/DESIGN.md §14): Lyra (the trophy on Logros), and a panel with the day's quests, the week's and the achievements. */
export function QuestsScreen() {
  const { t } = useTranslation();
  const clearance = useTabBarClearance();
  const scroll = useRef<ScrollViewInstance>(null);
  useScrollToTop(scroll);
  const { db } = useDatabase();
  const [tab, setTab] = useState<QuestTab>('daily');
  // A tab stays mounted once opened, so its bars and seals move once and not on every change of tab.
  const [opened, setOpened] = useState<ReadonlySet<QuestTab>>(new Set(['daily']));
  const loaded = useQuests(db, opened.has('weekly'));
  const today = loaded.status === 'ready' ? loaded.data : null;
  const mood = today && lyraMood(today.daily.map(({ quest }) => quest));

  // One watch for the header and the medals; only what is on screen loops.
  const animate = useMedalMotion(tab === 'achievements');
  const earned = today?.achievements.filter(({ completedOn }) => completedOn !== null).length;

  const open = (next: QuestTab) => {
    setTab(next);
    setOpened(new Set([...opened, next]));
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <View style={styles.screen}>
      {tab === 'achievements' ? (
        <MedalsHeader animate={animate} count={today && { earned: earned ?? 0, total: today.achievements.length }} />
      ) : (
        <NightHero
          scene="misiones"
          ground={nightScene.flatSky}
          pose={mood === 'allDone' ? 'love' : 'alert_resting'}
          line={today && mood ? t(`quests.lyra.${mood}.${lyraVariant(today.date)}`) : t('tabs.quests')}
          lyra={LYRA}
          bubble={BUBBLE}
        />
      )}
      <View style={[styles.panel, { paddingBottom: clearance }]}>
        <PixelPanel header={<QuestTabs value={tab} onChange={open} />}>
          <ScrollView ref={scroll} contentContainerStyle={styles.content}>
            {loaded.status === 'loading' && (
              <ThemedText variant="body" color="textMuted">
                {t('quests.loading')}
              </ThemedText>
            )}
            {loaded.status === 'failed' && <ThemedText variant="body">{t('quests.failed')}</ThemedText>}
            {loaded.status === 'ready' &&
              QUEST_TABS.filter((each) => opened.has(each)).map((each) => (
                <View key={each} style={each !== tab && styles.hidden}>
                  <Arrive index={0}>
                    <TabContent tab={each} quests={loaded.data} animate={animate} />
                  </Arrive>
                </View>
              ))}
          </ScrollView>
        </PixelPanel>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: nightScene.flatSky },
  panel: { flex: 1 },
  content: { padding: space.s3 },
  hidden: { display: 'none' },
});
