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
  /** What the session gained most visibly, drawn big behind her head, or null to show her alone. */
  gain: { count: number; label: string } | null;
}

/**
 * The top of a session's results (design/DESIGN.md §14, Session results): the gain as a giant number with Lyra's head
 * over its corner, then her verdict and one of three lines, picked as the screen appears.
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
        // A screen reader hears the gain from its card below.
        <View style={styles.block} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.hero}>
            <ThemedText variant="giantNumber" maxFontSizeMultiplier={NUMBER_SCALE_CAP} style={tabularNumbers}>
              {t('study.gainedHero', { value: new Intl.NumberFormat(i18n.language).format(gain.count) })}
            </ThemedText>
            <View style={styles.mascot}>{mascot}</View>
          </View>
          <ThemedText variant="bodyStrong" style={styles.centered}>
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
  // Beside the number, not placed over the block, so she moves out as the number gets wider. The margins take back the
  // empty room of her slot around her head.
  hero: { flexDirection: 'row', justifyContent: 'center' },
  mascot: { marginLeft: -space.s10, marginRight: -space.s9, marginTop: space.s7 },
  centered: { textAlign: 'center' },
  verdict: { marginTop: space.s4 },
});
