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
  withSpring,
} from 'react-native-reanimated';
import type { EntryAnimationsValues, LayoutAnimation } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AudioButton } from './audio-button';
import { Button } from './button';
import { giveFeedback } from './feedback';
import { Icon } from './icon';
import type { IconName } from './icon';
import { duration, ease, exitDurationShare, screenGutter, space, spring, useTheme } from './theme';
import type { Palette } from './theme';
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
  correct: { icon: 'check', tone: 'correct', background: 'correctSoft', title: 'feedback.correct', answer: 'feedback.correctAnswer' },
  wrong: { icon: 'close', tone: 'wrong', background: 'wrongSoft', title: 'feedback.wrong', answer: 'feedback.wrongAnswer' },
} as const satisfies Record<AnswerOutcome, { icon: IconName; tone: keyof Palette; background: keyof Palette; title: string; answer: string }>;

/** Slides up from below its own height with `springSoft` (no wobble). */
function slideUpSoft(values: EntryAnimationsValues): LayoutAnimation {
  'worklet';
  return {
    initialValues: { transform: [{ translateY: values.targetHeight }] },
    animations: { transform: [{ translateY: withSpring(0, spring.soft) }] },
  };
}

const exitDuration = Math.round(duration.base * exitDurationShare);
const slideDown = SlideOutDown.duration(exitDuration).easing(Easing.bezier(...ease.exit));
// With reduce motion the sheet fades instead of sliding; a fade is still shown so nothing pops (design/DESIGN.md §6).
const fadeIn = FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never);
const fadeOut = FadeOut.duration(Math.round(duration.fast * exitDurationShare)).reduceMotion(ReduceMotion.Never);

/**
 * Feedback after each answer (design/DESIGN.md §11): icon, a plain line, the word and its translation, audio and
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
        theme.elevation[2],
        {
          backgroundColor: theme.colors[look.background],
          borderTopStartRadius: theme.radius.xl,
          borderTopEndRadius: theme.radius.xl,
          paddingBottom: space.s6 + insets.bottom,
        },
      ]}
    >
      <View style={styles.headline}>
        <Icon name={look.icon} color={theme.colors[look.tone]} size={theme.size.iconLg} />
        <ThemedText variant="heading" color={look.tone} accessibilityRole="header" style={styles.flexText}>
          {t(look.title)}
        </ThemedText>
      </View>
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
      <Button variant="primary" label={t('feedback.continue')} onPress={onContinue} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  sheet: { gap: space.s4, paddingTop: space.s6, paddingHorizontal: screenGutter },
  headline: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  answer: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  flexText: { flex: 1 },
});
