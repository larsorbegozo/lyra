import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { MascotSlot } from '@/ui/mascot-slot';
import { space, tabularNumbers } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { SESSION_POSE, sessionMoment } from './session-moment';
import type { SessionAnswers } from './session-moment';

const LINES = ['a', 'b', 'c'] as const;

/** The big number is already far over any reading size, so it follows the system font only this far. */
const NUMBER_SCALE_CAP = 1.2;

interface SessionLyraProps {
  answers: SessionAnswers;
  keysEarned: number;
  /** What the session gained most visibly, drawn big beside her head, or null to show her alone. */
  gain: { count: number; label: string } | null;
}

/**
 * The top of a session's results (design/DESIGN.md §14, Session results): the gain as a giant number with Lyra's head
 * just past its corner, then her verdict and one of three lines, picked as the screen appears.
 */
export function SessionLyra({ answers, keysEarned, gain }: SessionLyraProps) {
  const { t, i18n } = useTranslation();
  const [variant] = useState(() => LINES[Math.floor(Math.random() * LINES.length)] ?? 'a');
  const moment = sessionMoment(answers, keysEarned);
  const mascot = <MascotSlot size="lg" avatar pose={SESSION_POSE[moment]} />;

  return (
    <View style={styles.block}>
      {gain === null ? (
        mascot
      ) : (
        <View style={styles.hero}>
          {/* The number and what it counts, read as one, with her beside them. */}
          <View accessible accessibilityLabel={`${gain.count} ${gain.label}`} style={styles.gain}>
            <ThemedText variant="giantNumber" maxFontSizeMultiplier={NUMBER_SCALE_CAP} style={tabularNumbers}>
              {t('study.gainedHero', { value: new Intl.NumberFormat(i18n.language).format(gain.count) })}
            </ThemedText>
            <ThemedText variant="heading" style={[styles.centered, styles.label]}>
              {gain.label}
            </ThemedText>
          </View>
          <View style={styles.mascot}>{mascot}</View>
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
  // Beside the number, not placed over the block, so she moves out as the number gets wider. The margins take back the
  // empty room of her slot around her head.
  hero: { flexDirection: 'row', justifyContent: 'center' },
  gain: { flexShrink: 1, alignItems: 'center' },
  // Up under the digits, past the room their line height leaves below them.
  label: { marginTop: -space.s4 },
  mascot: { marginLeft: -space.s10, marginRight: -space.s9, marginTop: space.s5, marginBottom: -space.s7 },
  centered: { textAlign: 'center' },
  verdict: { marginTop: space.s4 },
});
