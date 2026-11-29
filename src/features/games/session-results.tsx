import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated from 'react-native-reanimated';

import type { Completed } from '@/core/quests';
import { partLabel, partTitle } from '@/features/constellation/part-label';
import { achievementTitle, questTitle } from '@/features/quests/titles';
import { Button } from '@/ui/button';
import { Constellation } from '@/ui/constellation';
import { Icon } from '@/ui/icon';
import { radius, space, tabularNumbers, useTheme } from '@/ui/theme';
import type { Palette } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';
import { useReveal } from '@/ui/use-reveal';

import type { DayResult } from './day-result';
import type { SessionSummary } from './session-summary';
import { StreakBlock } from './streak-block';

interface SessionResultsProps {
  /** "Sesión completa" or "Repaso completo". */
  title: string;
  /** One caption under the score, or null for none: what the session's answers did not count for. */
  note: string | null;
  correct: number;
  total: number;
  /** Null when the sky could not be read: the results then show no constellation or gains from it. */
  summary: SessionSummary | null;
  /** Null when the session was not recorded: the results then say nothing about the streak or the goal. */
  day: DayResult | null;
  /** The quests and achievements the session completed, once known. */
  completed?: Completed | null;
  /** Something to offer under the streak, such as the daily reminder. */
  offer?: ReactNode;
  /** Opens the spend-a-key list, offered when the session earned a key. Without it no key is offered. */
  onSpendKey?: () => void;
  /** The buttons, right under the results so the whole block sits together in the middle of the screen. */
  actions: ReactNode;
}

/**
 * The end of a session (design/DESIGN.md §14, "Session results"), on the night sky: the constellation of the part studied, its stars
 * brightened by this session lighting one by one (a tap skips it), then how many words were right first try, what the
 * session gained, the week's streak, and the buttons.
 */
export function SessionResults(props: SessionResultsProps) {
  const { title, note, correct, total, summary, day, completed = null, offer, onSpendKey, actions } = props;
  const { t, i18n } = useTranslation();
  const { reveal, skip } = useReveal(summary?.sky?.steps ?? []);
  const part = summary?.sky?.part;
  const number = new Intl.NumberFormat(i18n.language);
  const pills = [
    summary !== null && summary.newWords > 0 && (
      <Pill key="new" label={t('study.newWords', { count: summary.newWords })} color="primaryText" />
    ),
    summary !== null && summary.movedUp > 0 && (
      <Pill key="up" label={t('study.movedUp', { count: summary.movedUp })} color="familiarText" />
    ),
    day?.goalReached === true && <Pill key="goal" label={t('study.goalReached')} color="starText" checked />,
  ].filter(Boolean);

  return (
    <View style={styles.block}>
      <ThemedText variant="label" color="starText" accessibilityRole="header" style={styles.centered}>
        {title}
      </ThemedText>
      {part !== undefined && (
        // The tap only skips the animation, which a screen reader does not need: it reads the finished sky's label.
        <Pressable onPress={skip} accessible={false} style={styles.hero}>
          <Constellation
            stars={part.stars}
            lines={part.lines}
            reveal={reveal}
            accessibilityLabel={partLabel(t, part)}
          />
        </Pressable>
      )}
      <View accessible accessibilityLabel={t('study.firstTry', { correct, total })} style={styles.score}>
        <ThemedText variant="wordHero" style={[styles.centered, tabularNumbers]}>
          {number.format(correct)}
          <ThemedText variant="title" color="textMuted">
            {t('study.scoreTotal', { total: number.format(total) })}
          </ThemedText>
        </ThemedText>
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {t('study.scoreLabel')}
        </ThemedText>
        {note !== null && (
          <ThemedText variant="caption" color="textMuted" style={[styles.centered, styles.note]}>
            {note}
          </ThemedText>
        )}
      </View>
      {pills.length > 0 && <View style={styles.pills}>{pills}</View>}
      {completed !== null && (
        // Never two milestones at once: the streak's is the one that moves.
        <CompletedPills completed={completed} celebrate={day?.streak.kind !== 'milestone'} />
      )}
      {summary !== null && summary.keysEarned > 0 && onSpendKey !== undefined && (
        <KeyEarned count={summary.keysEarned} first={summary.firstKey} onSpendKey={onSpendKey} />
      )}
      {part !== undefined && (
        <ThemedText variant="caption" color="textMuted" style={styles.centered}>
          {partTitle(t, part)}
        </ThemedText>
      )}
      {day !== null && <StreakBlock day={day} />}
      {offer}
      <View style={styles.actions}>{actions}</View>
    </View>
  );
}

/** A key the session earned, and the way to spend it (design/DESIGN.md §9, "Spending a key"). */
function KeyEarned({ count, first, onSpendKey }: { count: number; first: boolean; onSpendKey: () => void }) {
  const { t } = useTranslation();
  const { colors, size } = useTheme();
  return (
    <View style={[styles.key, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.keyTitle}>
        <Icon name="key" color={colors.star} size={size.iconMd} />
        <ThemedText variant="bodyStrong" color="starText" style={styles.keyTitleText}>
          {t('study.keyEarned', { count })}
        </ThemedText>
      </View>
      <ThemedText variant="body" color="textMuted">
        {t(first ? 'study.keyFirstBody' : 'study.keyEarnedBody')}
      </ThemedText>
      <Button variant="secondary" label={t('study.useKey')} onPress={onSpendKey} />
    </View>
  );
}

/** The quests and achievements the session completed (design/DESIGN.md §14, Misiones). */
function CompletedPills({ completed, celebrate }: { completed: Completed; celebrate: boolean }) {
  const { t } = useTranslation();
  const { style, pop } = usePop();
  const { quests, achievements } = completed;
  const achieved = achievements.length > 0;

  useEffect(() => {
    if (achieved && celebrate) pop();
  }, [achieved, celebrate, pop]);

  if (quests.length === 0 && !achieved) return null;
  return (
    <View style={styles.pills}>
      {quests.length > 0 && (
        <Pill label={t('quests.completed', { count: quests.length, title: questTitle(t, quests[0]) })} color="starText" checked />
      )}
      {achieved && (
        <Animated.View style={style}>
          <Pill
            label={t('quests.unlocked', { count: achievements.length, title: achievementTitle(t, achievements[0]) })}
            color="starText"
            checked
          />
        </Animated.View>
      )}
    </View>
  );
}

/** One thing the session gained, in the color of the state it is about (Aprendiendo for new words, Familiar for the rest). */
function Pill({ label, color, checked = false }: { label: string; color: keyof Palette; checked?: boolean }) {
  const { colors, size } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {checked && <Icon name="check" color={colors.star} size={size.iconXs} />}
      <ThemedText variant="label" color={color} style={[styles.centered, styles.pillLabel]}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.s4 },
  centered: { textAlign: 'center' },
  hero: { marginVertical: space.s4 },
  score: { alignItems: 'center' },
  note: { marginTop: space.s2 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.s2 },
  pillLabel: { flexShrink: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s1,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.s4,
    paddingVertical: space.s2,
  },
  actions: { gap: space.s3, marginTop: space.s4 },
  key: { gap: space.s3, padding: space.s4, borderWidth: 1, borderRadius: radius.lg },
  keyTitle: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  keyTitleText: { flex: 1 },
});
