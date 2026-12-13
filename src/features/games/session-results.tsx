import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SessionGains } from '@/core/constellation';
import { SessionLyra } from '@/features/lyra/session-lyra';
import type { SessionAnswers } from '@/features/lyra/session-moment';
import { NightScreen } from '@/ui/night-screen';
import { radius, screenGutter, space, stackedFontScale, tabularNumbers, useTheme } from '@/ui/theme';
import type { Palette } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

interface SessionResultsProps {
  /** "Sesión completa" or "Repaso completo". */
  title: string;
  /** One caption under the title, or null for none: what the session's answers did not count for. */
  note: string | null;
  /** How the first attempts went, which is what Lyra reacts to. */
  answers: SessionAnswers;
  /** Null when what the session changed could not be read: the summary is then only Lyra. */
  summary: SessionGains | null;
  /** Something to offer under the stats, such as the daily reminder, when no streak screen carried it. */
  offer?: ReactNode;
  /** The offer is on screen (it decides that itself). */
  offering?: boolean;
  /** The buttons, pinned under the summary. */
  actions: ReactNode;
}

/**
 * The summary of a session (design/DESIGN.md §14, Session results), a night screen: the gain and Lyra's verdict, the
 * stats as cards and the buttons pinned under it. What is zero is left out.
 */
export function SessionResults({ title, note, answers, summary, offer, offering = false, actions }: SessionResultsProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const newWords = summary?.newWords ?? 0;
  const movedUp = summary?.movedUp ?? 0;
  const gain =
    newWords > 0
      ? { count: newWords, label: t('study.newWordsTile', { count: newWords }) }
      : movedUp > 0
        ? { count: movedUp, label: t('study.movedUpTile', { count: movedUp }) }
        : null;

  return (
    <NightScreen seed="results" scenery>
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
            <SessionLyra answers={answers} gain={gain} offering={offering} />
            {/* The words that moved up get a card only when the new words took the giant number. */}
            <Stats answers={answers} movedUp={newWords > 0 ? movedUp : 0} />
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
  movedUp: number;
}

/**
 * The session's numbers side by side, wrapping rather than splitting a word, and one under the other at large text.
 */
function Stats({ answers: { total, correct }, movedUp }: StatsProps) {
  const { t, i18n } = useTranslation();
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  // Rounded down, so it only reads 100% when nothing was missed.
  const accuracy =
    total === 0 ? null : new Intl.NumberFormat(i18n.language, { style: 'percent' }).format(Math.floor((correct / total) * 100) / 100);
  return (
    <View style={[styles.cards, stacked && styles.stacked]}>
      {accuracy !== null && (
        <StatCard
          name={t('study.accuracyStat')}
          value={accuracy}
          ink="correct"
          spoken={t('study.accuracySpoken', { value: accuracy })}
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
    </View>
  );
}

/** One number under its name on a band of its color. */
function StatCard({ name, value, ink, spoken }: { name: string; value: string; ink: keyof Palette; spoken: string }) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={spoken}
      style={[styles.card, { borderColor: colors[ink], backgroundColor: colors.surface }]}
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

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: space.s6, paddingHorizontal: screenGutter, paddingBottom: space.s2 },
  centered: { textAlign: 'center' },
  body: { flexGrow: 1, justifyContent: 'center', gap: space.s6 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
  stacked: { flexDirection: 'column', flexWrap: 'nowrap' },
  card: { flexGrow: 1, borderWidth: 2, borderRadius: radius.lg, overflow: 'hidden' },
  band: { paddingVertical: space.s1, paddingHorizontal: space.s2 },
  value: { textAlign: 'center', paddingVertical: space.s2, paddingHorizontal: space.s2 },
  actions: { flexDirection: 'row', gap: space.s3, paddingHorizontal: screenGutter, paddingTop: space.s3 },
});
