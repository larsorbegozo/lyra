import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Completed } from '@/core/quests';
import { achievementTitle, questTitle } from '@/features/quests/titles';
import { Button } from '@/ui/button';
import { CompletionMedal } from '@/ui/completion-medal';
import { NightScreen } from '@/ui/night-screen';
import { duration, radius, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

const MEDAL_SIZE = 160;
/** Each card comes in this long after the one before, once the medal has drawn. */
const CARD_STEP_MS = 140;
const CARDS_AFTER_MS = 900;

/** Whether a session completed anything to show on this screen. */
export const hasCompleted = (completed: Completed | null): completed is Completed =>
  completed !== null && (completed.quests.length > 0 || completed.achievements.length > 0);

/**
 * The missions screen (design/DESIGN.md §14, Session results): after a session that completed daily or weekly quests or
 * unlocked achievements, a screen of their own with a medal that draws itself and one card for each. Nothing completed,
 * no screen. A night screen.
 */
export function MissionsScreen(props: { completed: Completed; onContinue: () => void }) {
  return (
    <NightScreen seed="missions" fadeIn>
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
    })),
    ...completed.achievements.map((achievement) => ({
      key: achievement.id,
      kind: t('quests.result.achievement'),
      title: achievementTitle(t, achievement),
    })),
  ];

  return (
      <View style={[styles.screen, { paddingTop: insets.top + space.s6, paddingBottom: insets.bottom + space.s4 }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.medal}>
            <CompletionMedal kind={achievements > 0 ? 'star' : 'check'} size={MEDAL_SIZE} />
          </View>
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
                <ThemedText variant="caption" color="starText">
                  {card.kind}
                </ThemedText>
                <ThemedText variant="bodyStrong">{card.title}</ThemedText>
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

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, justifyContent: 'center', gap: space.s5, paddingHorizontal: screenGutter },
  medal: { alignItems: 'center' },
  centered: { textAlign: 'center' },
  cards: { gap: space.s2 },
  card: { gap: space.s1, padding: space.s4, borderWidth: 1, borderRadius: radius.lg },
  footer: { paddingHorizontal: screenGutter, paddingTop: space.s3 },
});
