import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { skyLabel } from '@/features/constellation/sky-label';
import { CelebrationGlow, useCelebration } from '@/ui/celebration-glow';
import { Constellation } from '@/ui/constellation';
import { radius, space, tabularNumbers, useTheme } from '@/ui/theme';
import type { Palette } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { useReveal } from '@/ui/use-reveal';

import type { SessionSummary } from './session-summary';

interface SessionResultsProps {
  correct: number;
  total: number;
  /** Null when the sky could not be read: the results then show only the answers. */
  summary: SessionSummary | null;
  /** The buttons, right under the results so the whole block sits together in the middle of the screen. */
  actions: ReactNode;
}

/** How far the glow reaches past the constellation, so its rays spread into the sky around it. */
const GLOW_REACH = space.s9;

/**
 * The end of a session (design/DESIGN.md §14, "Session results"), on the night sky: the chapter's constellation over a
 * warm glow, its stars brightened by this session lighting one by one (a tap skips it) and a burst of sparkles when they
 * have, then how many words were right first try, what the session gained, and the buttons.
 */
export function SessionResults({ correct, total, summary, actions }: SessionResultsProps) {
  const { t, i18n } = useTranslation();
  const { reveal, skip } = useReveal(summary?.sky?.steps ?? []);
  const celebration = useCelebration(reveal?.progress);
  const chapter = summary?.sky?.chapter;
  const number = new Intl.NumberFormat(i18n.language);

  return (
    <View style={styles.block}>
      <ThemedText variant="label" color="starText" accessibilityRole="header" style={styles.centered}>
        {t('study.complete')}
      </ThemedText>
      {chapter !== undefined && (
        // The tap only skips the animation, which a screen reader does not need: it reads the finished sky's label.
        <Pressable onPress={skip} accessible={false} style={styles.hero}>
          <View style={styles.glow}>
            <CelebrationGlow strength={celebration.strength} burst={celebration.burst} />
          </View>
          <Constellation
            stars={chapter.stars}
            lines={chapter.lines}
            reveal={reveal}
            accessibilityLabel={skyLabel(t, chapter)}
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
      </View>
      {summary !== null && (summary.newWords > 0 || summary.movedUp > 0) && (
        <View style={styles.pills}>
          {summary.newWords > 0 && <Pill label={t('study.newWords', { count: summary.newWords })} color="primaryText" />}
          {summary.movedUp > 0 && <Pill label={t('study.movedUp', { count: summary.movedUp })} color="familiarText" />}
        </View>
      )}
      {chapter !== undefined && (
        <ThemedText variant="caption" color="textMuted" style={styles.centered}>
          {chapter.title}
        </ThemedText>
      )}
      <View style={styles.actions}>{actions}</View>
    </View>
  );
}

/** One thing the session gained, in the color of the state it is about (Aprendiendo for new words, Familiar for the rest). */
function Pill({ label, color }: { label: string; color: keyof Palette }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <ThemedText variant="label" color={color} style={styles.centered}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: space.s4 },
  centered: { textAlign: 'center' },
  hero: { marginVertical: space.s4 },
  glow: { position: 'absolute', top: -GLOW_REACH, right: -GLOW_REACH, bottom: -GLOW_REACH, left: -GLOW_REACH },
  score: { alignItems: 'center' },
  pills: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.s2 },
  pill: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.s4,
    paddingVertical: space.s2,
  },
  actions: { gap: space.s3, marginTop: space.s4 },
});
