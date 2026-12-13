import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SessionGains } from '@/core/constellation';
import { LYRA_ART } from '@/features/lyra/lyra-art';
import { sessionMoment } from '@/features/lyra/session-moment';
import type { SessionAnswers } from '@/features/lyra/session-moment';
import { MotionSprite } from '@/ui/motion-sprite';
import type { MotionArt } from '@/ui/motion-sprite';
import { NightScreen } from '@/ui/night-screen';
import { PACK_ICONS } from '@/ui/pack-icons';
import { ResultsHero } from '@/ui/results-hero';
import { paper, radius, screenGutter, space, stackedFontScale, tabularNumbers } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The big number is already far over any reading size, so it follows the system font only this far. */
const NUMBER_SCALE_CAP = 1.2;
const ICON_SIZE = 40;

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
 * The summary of a session (design/DESIGN.md §14, Session results), a night screen: Lyra's verdict over her, the
 * gain, the stats as cards and the buttons pinned under it. What is zero is left out.
 */
export function SessionResults({ title, note, answers, summary, offer, offering = false, actions }: SessionResultsProps) {
  const { t, i18n } = useTranslation();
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
    <NightScreen seed="results" look="results">
      <View style={[styles.screen, { paddingTop: insets.top + space.s4 }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <ResultsHero
            title={t(`study.lyra.${sessionMoment(answers)}.title`)}
            art={LYRA_ART[offering ? 'love' : 'reading']}
          />
          <View>
            <ThemedText variant="label" style={styles.centered}>
              {title}
            </ThemedText>
            {note !== null && (
              <ThemedText variant="caption" color="textMuted" style={styles.centered}>
                {note}
              </ThemedText>
            )}
          </View>
          {gain !== null && (
            // The number and what it counts, read as one.
            <View accessible accessibilityLabel={`${gain.count} ${gain.label}`} style={styles.gain}>
              <ThemedText variant="wordHero" color="starText" maxFontSizeMultiplier={NUMBER_SCALE_CAP} style={tabularNumbers}>
                {t('study.gainedHero', { value: new Intl.NumberFormat(i18n.language).format(gain.count) })}
              </ThemedText>
              <ThemedText variant="heading" style={styles.centered}>
                {gain.label}
              </ThemedText>
            </View>
          )}
          {/* The words that moved up get a card only when the new words took the giant number. */}
          <Stats answers={answers} movedUp={newWords > 0 ? movedUp : 0} />
          {offer}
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
          icon={PACK_ICONS.target}
          ink={paper.good}
          spoken={t('study.accuracySpoken', { value: accuracy })}
        />
      )}
      {movedUp > 0 && (
        <StatCard
          name={t('study.movedUpStat')}
          value={String(movedUp)}
          icon={PACK_ICONS.stairs}
          ink={paper.value}
          spoken={`${movedUp} ${t('study.movedUpTile', { count: movedUp })}`}
        />
      )}
    </View>
  );
}

/** One number under its icon and over its name, on a cream card. */
function StatCard({ name, value, icon, ink, spoken }: { name: string; value: string; icon: MotionArt; ink: string; spoken: string }) {
  return (
    <View accessible accessibilityLabel={spoken} style={styles.card}>
      <MotionSprite {...icon} width={ICON_SIZE} />
      <ThemedText variant="title" style={[styles.centered, tabularNumbers, { color: ink }]}>
        {value}
      </ThemedText>
      <ThemedText variant="label" style={[styles.centered, styles.name]}>
        {name}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, gap: space.s4, paddingHorizontal: screenGutter, paddingBottom: space.s2 },
  centered: { textAlign: 'center' },
  gain: { alignItems: 'center' },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s3 },
  stacked: { flexDirection: 'column', flexWrap: 'nowrap' },
  card: {
    flexGrow: 1,
    flexBasis: 0,
    alignItems: 'center',
    gap: space.s1,
    padding: space.s3,
    borderRadius: radius.lg,
    backgroundColor: paper.face,
    boxShadow: `0px 4px 0px 0px ${paper.lip}`,
  },
  name: { color: paper.ink },
  actions: { flexDirection: 'row', gap: space.s3, paddingHorizontal: screenGutter, paddingTop: space.s3 },
});
