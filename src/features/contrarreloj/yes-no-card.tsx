import { useEffect } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Button } from '@/ui/button';
import { FitText } from '@/ui/fit-text';
import { GamePrompt } from '@/ui/game-prompt';
import { Icon } from '@/ui/icon';
import { duration, spring, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import divider from '../../../assets/games/pair-divider.png';
import { shownTerm, shownTranslation } from '../vocabulary/word-text';
import type { YesNoQuestion } from './question';
import { useCardAnswer } from './use-card-answer';
import type { CardProps } from './use-card-answer';

/** A swipe answers past this share of the screen's width, or when flicked faster than this (dp per second). */
const ANSWER_SHARE = 0.25;
const ANSWER_VELOCITY = 600;
/** How far a finger goes sideways before the swipe starts. */
const START_X = 12;

type YesNoCardProps = { question: YesNoQuestion } & CardProps;

/**
 * One Sí o no card (design/DESIGN.md §14, Contrarreloj): swipe it right for yes or left for no, or tap the buttons, which
 * are always there. A right answer flies the card off; a wrong one keeps it, showing the right translation.
 */
export function YesNoCard({ question, onAnswer, onComplete }: YesNoCardProps) {
  const { t } = useTranslation();
  const { colors, radius, size, raised } = useTheme();
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const spoken = `${shownTerm(question.word)}. ${question.translation}`;
  const { given, answer } = useCardAnswer<boolean>(question.word.id, spoken, { onAnswer, onComplete });
  const said = given?.value ?? null;
  const outcome = given === null ? null : given.correct ? 'correct' : 'wrong';
  const say = (saidYes: boolean) => answer(saidYes, saidYes === question.isRight);

  useEffect(() => {
    if (outcome !== 'correct' || reduceMotion) return;
    // Seen long enough to read the check, then gone before the next card.
    offset.set(
      withDelay(duration.answerRight - duration.fast, withTiming(said ? width : -width, { duration: duration.fast })),
    );
  }, [outcome, said, reduceMotion, width, offset]);

  const pan = usePanGesture({
    testID: 'yes-no-swipe',
    enabled: said === null,
    activeOffsetX: [-START_X, START_X],
    onUpdate: ({ translationX }) => {
      'worklet';
      offset.set(translationX);
    },
    onDeactivate: ({ translationX, velocityX, canceled }) => {
      'worklet';
      const saidYes = translationX > 0;
      const far =
        Math.abs(translationX) > width * ANSWER_SHARE || velocityX * (saidYes ? 1 : -1) > ANSWER_VELOCITY;
      offset.set(withSpring(0, spring.settle));
      if (!canceled && far) scheduleOnRN(say, saidYes);
    },
  });

  const cardStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  return (
    <View style={styles.block}>
      <GamePrompt emblem="hourglass" text={t('contrarreloj.yesNoPrompt')} />
      <View style={styles.middle}>
        <GestureDetector gesture={pan}>
          <Animated.View
            style={[
              styles.card,
              raised?.panel,
              { borderRadius: radius.xl },
              outcome !== null && { borderColor: colors[outcome] },
              cardStyle,
            ]}
          >
            <FitText variant="wordHero" color="headword" style={styles.centered}>
              {shownTerm(question.word)}
            </FitText>
            <Image source={divider} style={styles.divider} />
            <ThemedText variant="title" style={styles.centered}>
              {question.translation}
            </ThemedText>
            {outcome !== null && (
              <View accessibilityLiveRegion="polite" style={styles.outcome}>
                <Icon name={outcome === 'correct' ? 'check' : 'close'} color={colors[outcome]} size={size.iconLg} />
                <ThemedText variant="bodyStrong" color={outcome} style={styles.centered}>
                  {outcome === 'correct'
                    ? t('contrarreloj.right')
                    : t('contrarreloj.answerWas', { translation: shownTranslation(question.word) })}
                </ThemedText>
              </View>
            )}
          </Animated.View>
        </GestureDetector>
      </View>
      <View style={styles.buttons}>
        <View style={styles.button}>
          <Button large variant="wrong" icon="close" label={t('contrarreloj.no')} onPress={() => say(false)} />
        </View>
        <View style={styles.button}>
          <Button large variant="correct" icon="check" label={t('contrarreloj.yes')} onPress={() => say(true)} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { flexGrow: 1, gap: space.s4 },
  middle: { flexGrow: 1, justifyContent: 'center' },
  card: { gap: space.s4, padding: space.s6 },
  divider: { alignSelf: 'center', width: 174, height: 36 },
  centered: { textAlign: 'center' },
  outcome: { alignItems: 'center', gap: space.s2 },
  buttons: { flexDirection: 'row', gap: space.s3 },
  button: { flex: 1 },
});
