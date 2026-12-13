import { ScrollView, StyleSheet, View } from 'react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown, ReduceMotion, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Completed } from '@/core/quests';
import { LYRA_ART } from '@/features/lyra/lyra-art';
import { achievementTitle, questTitle } from '@/features/quests/titles';
import { Button } from '@/ui/button';
import { MotionSprite } from '@/ui/motion-sprite';
import { NightScreen } from '@/ui/night-screen';
import { PACK_ICONS } from '@/ui/pack-icons';
import { ProgressBar } from '@/ui/progress-bar';
import { ResultsHero } from '@/ui/results-hero';
import { duration, paper, radius, screenGutter, size, space, tabularNumbers } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** Each card comes in this long after the one before, once the screen has settled. */
const CARD_STEP_MS = 120;
const CARDS_AFTER_MS = 500;
const ICON_SIZE = 40;
/** How long after its card comes in a daily quest's bar starts to fill. */
const BAR_AFTER_MS = 450;

/** Whether a session completed anything to show on this screen. */
export const hasCompleted = (completed: Completed | null): completed is Completed =>
  completed !== null && (completed.quests.length > 0 || completed.achievements.length > 0);

/**
 * The missions screen (design/DESIGN.md §14, Session results): after a session that completed daily or weekly quests or
 * unlocked achievements, a screen of their own with Lyra and one card for each, its icon and check drawing themselves. Nothing completed,
 * no screen. A night screen.
 */
export function MissionsScreen(props: { completed: Completed; onContinue: () => void }) {
  return (
    <NightScreen seed="missions" fadeIn look="results">
      <MissionsContent {...props} />
    </NightScreen>
  );
}

// Inside the night screen, so its cards take the dark palette.
function MissionsContent({ completed, onContinue }: { completed: Completed; onContinue: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const quests = completed.quests.length;
  const achievements = completed.achievements.length;
  const questsDone = t('quests.result.questCount', { count: quests });
  const achievementsDone = t('quests.result.achievementCount', { count: achievements });
  const done =
    quests > 0 && achievements > 0
      ? t('quests.result.doneBoth', { quests: questsDone, achievements: achievementsDone })
      : t('quests.result.done', { items: quests > 0 ? questsDone : achievementsDone });
  const cards = [
    ...completed.quests.map((quest) => ({
      key: quest.id,
      kind: t(quest.period === 'daily' ? 'quests.result.daily' : 'quests.result.weekly'),
      title: questTitle(t, quest),
      // Only a day's quest shows its bar filling.
      bar: quest.period === 'daily' ? { from: quest.from, target: quest.target } : null,
      icon: quest.period === 'daily' ? PACK_ICONS.book : PACK_ICONS.dumbbell,
    })),
    ...completed.achievements.map((achievement) => ({
      key: achievement.id,
      kind: t('quests.result.achievement'),
      title: achievementTitle(t, achievement),
      bar: null,
      icon: achievement.metric === 'streak' ? PACK_ICONS.flame : PACK_ICONS.trophy,
    })),
  ];

  return (
      <View style={[styles.screen, { paddingTop: insets.top + space.s4, paddingBottom: insets.bottom + space.s4 }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <ResultsHero title={t('quests.result.both')} art={LYRA_ART.achievement} />
          <View>
            <ThemedText variant="title" color="starText" style={styles.centered}>
              {t('quests.result.hooray')}
            </ThemedText>
            <ThemedText variant="label" style={styles.centered}>
              {done}
            </ThemedText>
          </View>
          <View style={styles.cards}>
            {cards.map((card, index) => {
              const delay = CARDS_AFTER_MS + index * CARD_STEP_MS;
              return (
                <Animated.View
                  key={card.key}
                  entering={FadeInDown.duration(duration.base).delay(delay).reduceMotion(ReduceMotion.System)}
                  style={styles.card}
                  accessible
                  accessibilityLabel={`${card.kind}. ${card.title}`}
                >
                  <MotionSprite {...card.icon} width={ICON_SIZE} startAfterMs={delay} />
                  <View style={styles.words}>
                    <ThemedText variant="caption" style={styles.kind}>
                      {card.kind}
                    </ThemedText>
                    <ThemedText variant="bodyStrong" style={styles.ink}>
                      {card.title}
                    </ThemedText>
                    {card.bar !== null && <DailyBar {...card.bar} delay={delay + BAR_AFTER_MS} />}
                  </View>
                  <MotionSprite {...PACK_ICONS.check} width={size.iconLg} startAfterMs={delay} />
                </Animated.View>
              );
            })}
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button large variant="primary" label={t('study.streakContinue')} onPress={onContinue} />
        </View>
      </View>
  );
}

/** A day's quest as it was when the session began, filling to complete once its card has come in. */
function DailyBar({ from, target, delay }: { from: number; target: number; delay: number }) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const [shown, setShown] = useState(reduceMotion ? target : from);
  useEffect(() => {
    if (shown === target) return;
    const timer = setTimeout(() => setShown(target), delay);
    return () => clearTimeout(timer);
  }, [shown, target, delay]);
  return (
    <View style={styles.bar}>
      <ProgressBar progress={shown / target} tone="correct" accessibilityLabel={t('quests.count', { progress: shown, target })} />
      <ThemedText variant="caption" style={[styles.good, tabularNumbers]}>
        {t('quests.count', { progress: shown, target })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: space.s4, paddingHorizontal: screenGutter, paddingBottom: space.s2 },
  centered: { textAlign: 'center' },
  cards: { gap: space.s3 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3,
    padding: space.s4,
    borderRadius: radius.lg,
    backgroundColor: paper.face,
    boxShadow: `0px 4px 0px 0px ${paper.lip}`,
  },
  words: { flex: 1 },
  kind: { color: paper.inkSoft },
  ink: { color: paper.ink },
  good: { color: paper.good },
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.s3, marginTop: space.s2 },
  footer: { paddingHorizontal: screenGutter, paddingTop: space.s3 },
});
