import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Trans, useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  ReduceMotion,
  SlideOutDown,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AudioButton } from './audio-button';
import { Button } from './button';
import { giveFeedback } from './feedback';
import { MascotSlot } from './mascot-slot';
import { slideUpSoft } from './sheet-motion';
import { duration, ease, exitDurationShare, screenGutter, space, useTheme } from './theme';
import type { Palette } from './theme';
import type { MascotPose } from './mascot-poses';
import { ThemedText } from './themed-text';

export type AnswerOutcome = 'correct' | 'wrong';

interface FeedbackSheetProps {
  outcome: AnswerOutcome;
  /** The word in the target language. */
  term: string;
  /** Its translation in the learner's language. */
  translation: string;
  /** The word's recording, or null when the pack has none (then no audio button). */
  audio: { onPlay: () => void; playing: boolean } | null;
  onContinue: () => void;
  /** The game plays the word's recording as the sheet appears, so the answer's sound stays out of its way. */
  playsWord?: boolean;
}

const looks = {
  correct: { tone: 'correct', pose: 'happy', title: 'feedback.correct', answer: 'feedback.correctAnswer' },
  wrong: { tone: 'wrong', pose: 'curious', title: 'feedback.wrong', answer: 'feedback.wrongAnswer' },
} as const satisfies Record<AnswerOutcome, { tone: keyof Palette; pose: MascotPose; title: string; answer: string }>;

const exitDuration = Math.round(duration.base * exitDurationShare);
const slideDown = SlideOutDown.duration(exitDuration).easing(Easing.bezier(...ease.exit));
// With reduce motion the sheet fades instead of sliding; a fade is still shown so nothing pops (design/DESIGN.md §6).
const fadeIn = FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never);
const fadeOut = FadeOut.duration(Math.round(duration.fast * exitDurationShare)).reduceMotion(ReduceMotion.Never);

/**
 * Feedback after each answer (design/DESIGN.md §11, §14 Pixel look): Lyra on a dark panel, a plain line, the word and its translation, audio and
 * "Seguir". Place it at the bottom of the game screen so it never covers the answer the learner gave. No jokes here.
 * Mount and unmount the sheet itself inside a container that stays mounted: Reanimated plays the exit animation only
 * when this view is the one removed.
 */
export function FeedbackSheet({ outcome, term, translation, audio, onContinue, playsWord = false }: FeedbackSheetProps) {
  const { t } = useTranslation();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const look = looks[outcome];

  // A light tap and a rising chime for a correct answer, firmer and lower for a wrong one (design/DESIGN.md §7).
  useEffect(() => {
    giveFeedback(outcome, { sound: !playsWord });
  }, [outcome, playsWord]);

  return (
    <Animated.View
      entering={reduceMotion ? fadeIn : slideUpSoft}
      exiting={reduceMotion ? fadeOut : slideDown}
      accessibilityLiveRegion="polite"
      style={[
        styles.sheet,
        {
          backgroundColor: theme.colors.surfaceRaised,
          borderColor: theme.colors.border,
          borderTopStartRadius: theme.radius.xl,
          borderTopEndRadius: theme.radius.xl,
          paddingBottom: space.s4 + insets.bottom,
        },
      ]}
    >
      <View style={styles.said}>
        <View style={styles.lyra}>
          <MascotSlot size="md" pose={look.pose} />
        </View>
        <View style={styles.words}>
          <ThemedText variant="title" color={look.tone} accessibilityRole="header">
            {t(look.title)}
          </ThemedText>
          <View style={styles.answer}>
            <ThemedText variant="body" style={styles.flexText}>
              <Trans
                i18nKey={look.answer}
                values={{ term, translation }}
                components={{ strong: <ThemedText variant="bodyStrong" /> }}
              />
            </ThemedText>
            {audio !== null && <AudioButton onPlay={audio.onPlay} playing={audio.playing} />}
          </View>
        </View>
      </View>
      <Button variant="primary" label={t('feedback.continue')} onPress={onContinue} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: { gap: space.s4, paddingTop: space.s4, paddingHorizontal: screenGutter, borderTopWidth: 1 },
  said: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  // She stands a little above the panel's edge, as in the reference.
  lyra: { marginTop: -space.s8 },
  words: { flex: 1, gap: space.s2 },
  answer: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  flexText: { flex: 1 },
});
