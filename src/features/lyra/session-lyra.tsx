import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MotionSprite } from '@/ui/motion-sprite';
import { size, space, tabularNumbers } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { LYRA_ART } from './lyra-art';
import { sessionMoment } from './session-moment';
import type { SessionAnswers } from './session-moment';

const LINES = ['a', 'b', 'c'] as const;

/** The big number is already far over any reading size, so it follows the system font only this far. */
const NUMBER_SCALE_CAP = 1.2;

interface SessionLyraProps {
  answers: SessionAnswers;
  /** What the session gained most visibly, drawn big under her, or null to show her alone. */
  gain: { count: number; label: string } | null;
  /** The reminder is being offered under the summary: she holds a heart instead of her book. */
  offering: boolean;
}

/**
 * The top of a session's results (design/DESIGN.md §14, Session results): Lyra, the gain as a giant number, then her
 * verdict and one of three lines, picked as the screen appears.
 */
export function SessionLyra({ answers, gain, offering }: SessionLyraProps) {
  const { t, i18n } = useTranslation();
  const [variant] = useState(() => LINES[Math.floor(Math.random() * LINES.length)] ?? 'a');
  const moment = sessionMoment(answers);

  return (
    <View style={styles.block}>
      <MotionSprite {...LYRA_ART[offering ? 'love' : 'reading']} width={size.mascotLg} style={styles.mascot} />
      {gain !== null && (
        // The number and what it counts, read as one.
        <View accessible accessibilityLabel={`${gain.count} ${gain.label}`} style={styles.gain}>
          <ThemedText variant="giantNumber" maxFontSizeMultiplier={NUMBER_SCALE_CAP} style={tabularNumbers}>
            {t('study.gainedHero', { value: new Intl.NumberFormat(i18n.language).format(gain.count) })}
          </ThemedText>
          <ThemedText variant="heading" style={[styles.centered, styles.label]}>
            {gain.label}
          </ThemedText>
        </View>
      )}
      <ThemedText
        variant="display"
        // Gold, the mastered star's color, only when every word was right the first time.
        color={moment === 'flawless' ? 'starText' : 'text'}
        accessibilityRole="header"
        style={[styles.centered, styles.verdict]}
      >
        {t(`study.lyra.${moment}.title`)}
      </ThemedText>
      <ThemedText variant="body" color="textMuted" style={styles.centered}>
        {t('home.lyra.said', { line: t(`study.lyra.${moment}.${variant}`) })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { alignSelf: 'stretch', alignItems: 'center', gap: space.s2 },
  // The art leaves the top of its box empty.
  mascot: { marginTop: -space.s9 },
  gain: { alignItems: 'center' },
  // Up under the digits, past the room their line height leaves below them.
  label: { marginTop: -space.s4 },
  centered: { textAlign: 'center' },
  verdict: { marginTop: space.s4 },
});
