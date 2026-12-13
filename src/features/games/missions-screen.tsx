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
import { ProgressBar } from '@/ui/progress-bar';
import { duration, radius, screenGutter, size, space, tabularNumbers, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** A card's mark: a trophy or a check that draws itself once. */
const MARKS = {
  achievement: {
    moving: require('../../../assets/motion/trophy.webp'),
    still: require('../../../assets/motion/still/trophy.png'),
  },
  quest: {
    moving: require('../../../assets/motion/completed.webp'),
    still: require('../../../assets/motion/still/completed.png'),
  },
};
/** Each card comes in this long after the one before, once the screen has settled. */
const CARD_STEP_MS = 120;
const CARDS_AFTER_MS = 500;
/** How long after its card comes in a daily quest's bar starts to fill. */
const BAR_AFTER_MS = 450;

/** Whether a session completed anything to show on this screen. */
export const hasCompleted = (completed: Completed | null): completed is Completed =>
  completed !== null && (completed.quests.length > 0 || completed.achievements.length > 0);

/**
 * The missions screen (design/DESIGN.md §14, Session results): after a session that completed daily or weekly quests or
 * unlocked achievements, a screen of their own with Lyra and one card for each, its mark drawing itself. Nothing completed,
 * no screen. A night screen.
 */
export function MissionsScreen(props: { completed: Completed; onContinue: () => void }) {
  return (
    <NightScreen seed="missions" fadeIn scenery>
      <MissionsContent {...props} />
    </NightScreen>
  );
}

// Inside the night screen, so its cards take the dark palette.
function MissionsContent({ completed, onContinue }: { completed: Completed; onContinue: () => void }) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const quests = completed.quests.length;
  const achievements = completed.achievements.length;
  const heading =
    achievements === 0
      ? t('quests.result.questsDone', { count: quests })
      : quests === 0
        ? t('quests.result.achievementsDone', { count: achievements })
        : t('quests.result.both');
  const cards = [
    ...completed.quests.map((quest) => ({
      key: quest.id,
      kind: t(quest.period === 'daily' ? 'quests.result.daily' : 'quests.result.weekly'),
      title: questTitle(t, quest),
      // Only a day's quest shows its bar filling.
      bar: quest.period === 'daily' ? { from: quest.from, target: quest.target } : null,
      mark: MARKS.quest,
    })),
    ...completed.achievements.map((achievement) => ({
      key: achievement.id,
      kind: t('quests.result.achievement'),
      title: achievementTitle(t, achievement),
      bar: null,
      mark: MARKS.achievement,
    })),
  ];

  return (
      <View style={[styles.screen, { paddingTop: insets.top + space.s6, paddingBottom: insets.bottom + space.s4 }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <MotionSprite {...LYRA_ART.achievement} width={size.mascotLg} style={styles.mascot} />
          <ThemedText variant="title" accessibilityRole="header" style={styles.centered}>
            {heading}
          </ThemedText>
          <View style={styles.cards}>
            {cards.map((card, index) => (
              <Animated.View
                key={card.key}
                entering={FadeInDown.duration(duration.base).delay(CARDS_AFTER_MS + index * CARD_STEP_MS).reduceMotion(ReduceMotion.System)}
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
                accessible
                accessibilityLabel={`${card.kind}. ${card.title}`}
              >
                <View style={styles.head}>
                  <MotionSprite {...card.mark} width={size.iconLg} startAfterMs={CARDS_AFTER_MS + index * CARD_STEP_MS} />
                  <View style={styles.words}>
                    <ThemedText variant="caption" color="starText">
                      {card.kind}
                    </ThemedText>
                    <ThemedText variant="bodyStrong">{card.title}</ThemedText>
                  </View>
                </View>
                {card.bar !== null && <DailyBar {...card.bar} delay={CARDS_AFTER_MS + index * CARD_STEP_MS + BAR_AFTER_MS} />}
              </Animated.View>
            ))}
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Button variant="primary" label={t('study.streakContinue')} onPress={onContinue} />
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
      <ProgressBar progress={shown / target} tone="primary" accessibilityLabel={t('quests.count', { progress: shown, target })} />
      <ThemedText variant="caption" color="textMuted" style={tabularNumbers}>
        {t('quests.count', { progress: shown, target })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', gap: space.s5, paddingHorizontal: screenGutter },
  // The art leaves the top of its box empty.
  mascot: { alignSelf: 'center', marginTop: -space.s9 },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  words: { flex: 1 },
  centered: { textAlign: 'center' },
  cards: { gap: space.s2 },
  card: { gap: space.s1, padding: space.s4, borderWidth: 1, borderRadius: radius.lg },
  bar: { flexDirection: 'row', alignItems: 'center', gap: space.s3, marginTop: space.s2 },
  footer: { paddingHorizontal: screenGutter, paddingTop: space.s3 },
});
