import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PartProgress } from '@/core/keys';
import { SessionLyra } from '@/features/lyra/session-lyra';
import type { SessionAnswers } from '@/features/lyra/session-moment';
import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { NightScreen } from '@/ui/night-screen';
import { radius, screenGutter, space, stackedFontScale, tabularNumbers, useTheme } from '@/ui/theme';
import type { Palette } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { SessionSummary } from './session-summary';

interface SessionResultsProps {
  /** "Sesión completa" or "Repaso completo". */
  title: string;
  /** One caption under the title, or null for none: what the session's answers did not count for. */
  note: string | null;
  /** How the first attempts went, which is what Lyra reacts to. */
  answers: SessionAnswers;
  /** Null when what the session changed could not be read: the summary is then only Lyra. */
  summary: SessionSummary | null;
  /** Something to offer under the stats, such as the daily reminder, when no streak screen carried it. */
  offer?: ReactNode;
  /** Opens the spend-a-key list, offered when the session earned a key. Without it no key is offered. */
  onSpendKey?: () => void;
  /** The buttons, pinned under the summary. */
  actions: ReactNode;
}

/**
 * The summary of a session (design/DESIGN.md §14, Session results), a night screen: the gain and Lyra's verdict, the
 * stats as cards, a key if it earned one, and the buttons pinned under it. What is zero is left out.
 */
export function SessionResults({ title, note, answers, summary, offer, onSpendKey, actions }: SessionResultsProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const newWords = summary?.newWords ?? 0;
  const movedUp = summary?.movedUp ?? 0;
  const toKey = summary?.toKey ?? null;
  const gain =
    newWords > 0
      ? { count: newWords, label: t('study.newWordsTile', { count: newWords }) }
      : movedUp > 0
        ? { count: movedUp, label: t('study.movedUpTile', { count: movedUp }) }
        : null;

  return (
    <NightScreen seed="results">
      <View style={[styles.screen, { paddingTop: insets.top + space.s6 }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <View>
            <ThemedText variant="label" color="textMuted" style={styles.centered}>
              {title}
            </ThemedText>
            {note !== null && (
              <ThemedText variant="caption" color="textMuted" style={styles.centered}>
                {note}
              </ThemedText>
            )}
          </View>
          {/* Centered as one block, so the cards stay right under her line instead of down by the buttons. */}
          <View style={styles.body}>
            <SessionLyra answers={answers} keysEarned={summary?.keysEarned ?? 0} gain={gain} />
            <Stats answers={answers} newWords={newWords} movedUp={movedUp} toKey={toKey} />
            {summary !== null && summary.keysEarned > 0 && onSpendKey !== undefined && (
              <KeyEarned count={summary.keysEarned} first={summary.firstKey} onSpendKey={onSpendKey} />
            )}
            {offer}
          </View>
        </ScrollView>
        <View style={[styles.actions, { paddingBottom: insets.bottom + space.s3 }]}>{actions}</View>
      </View>
    </NightScreen>
  );
}

interface StatsProps {
  answers: SessionAnswers;
  newWords: number;
  movedUp: number;
  toKey: PartProgress | null;
}

/**
 * The session's numbers side by side, wrapping rather than splitting a word, and one under the other at large text.
 */
function Stats({ answers: { total, correct }, newWords, movedUp, toKey }: StatsProps) {
  const { t, i18n } = useTranslation();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  if (total === 0 && newWords === 0 && movedUp === 0 && toKey === null) return null;
  // Rounded down, so it only reads 100% when nothing was missed.
  const accuracy =
    total === 0 ? null : new Intl.NumberFormat(i18n.language, { style: 'percent' }).format(Math.floor((correct / total) * 100) / 100);
  return (
    <View style={styles.stats}>
      <View style={[styles.cards, stacked && styles.stacked]}>
        {accuracy !== null && (
          <StatCard
            name={t('study.accuracyStat')}
            value={accuracy}
            ink="correct"
            spoken={t('study.accuracySpoken', { value: accuracy })}
          />
        )}
        {newWords > 0 && (
          <StatCard
            name={t('study.newStat')}
            value={String(newWords)}
            ink="primaryText"
            spoken={`${newWords} ${t('study.newWordsTile', { count: newWords })}`}
          />
        )}
        {movedUp > 0 && (
          <StatCard
            name={t('study.movedUpStat')}
            value={String(movedUp)}
            ink="familiarText"
            spoken={`${movedUp} ${t('study.movedUpTile', { count: movedUp })}`}
          />
        )}
        {toKey !== null && (
          <StatCard
            name={t('study.keyStat')}
            value={t('study.keyStatValue', { done: toKey.done, total: toKey.needed })}
            ink="starText"
            spoken={t('group.keyProgress', { done: toKey.done, total: toKey.needed })}
          />
        )}
      </View>
      {toKey !== null && toKey.waiting > 0 && (
        // Why today's right answers have not moved the key yet (design/DESIGN.md §9, "Why a key has not come").
        <ThemedText variant="caption" color="textMuted" style={styles.centered}>
          {t('group.waiting', { count: toKey.waiting })}
        </ThemedText>
      )}
    </View>
  );
}

/** One number under its name on a band of its color. */
function StatCard({ name, value, ink, spoken }: { name: string; value: string; ink: keyof Palette; spoken: string }) {
  const { colors } = useTheme();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={[styles.card, !stacked && styles.share, { borderColor: colors[ink], backgroundColor: colors.surface }]}
    >
      <View style={[styles.band, { backgroundColor: colors[ink] }]}>
        <ThemedText variant="label" color="sky" style={styles.centered}>
          {name}
        </ThemedText>
      </View>
      <ThemedText variant="title" color={ink} style={[styles.value, tabularNumbers]}>
        {value}
      </ThemedText>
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

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: space.s6, paddingHorizontal: screenGutter, paddingBottom: space.s2 },
  centered: { textAlign: 'center' },
  body: { flexGrow: 1, justifyContent: 'center', gap: space.s6 },
  stats: { gap: space.s2 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
  stacked: { flexDirection: 'column', flexWrap: 'nowrap' },
  card: { borderWidth: 2, borderRadius: radius.lg, overflow: 'hidden' },
  share: { flexGrow: 1 },
  band: { paddingVertical: space.s1, paddingHorizontal: space.s2 },
  value: { textAlign: 'center', paddingVertical: space.s2, paddingHorizontal: space.s2 },
  actions: { flexDirection: 'row', gap: space.s3, paddingHorizontal: screenGutter, paddingTop: space.s3 },
  key: { gap: space.s3, padding: space.s4, borderWidth: 1, borderRadius: radius.lg },
  keyTitle: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  keyTitleText: { flex: 1 },
});
