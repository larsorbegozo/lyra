import { Image, StyleSheet, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import type { CSSAnimationProperties } from 'react-native-reanimated';

import { AudioButton } from '@/ui/audio-button';
import { Button } from '@/ui/button';
import { duration, space } from '@/ui/theme';

import waveLeft from '../../../../assets/games/wave-left.png';
import waveRight from '../../../../assets/games/wave-right.png';
import { ChoiceBoard } from '../choice/choice-board';
import { useChoice } from '../choice/use-choice';
import type { BoardProps } from '../game';
import type { ListeningRound } from './round';

// Outside StyleSheet.create, whose types do not know animations.
const moving: CSSAnimationProperties = {
  animationName: {
    from: { transform: [{ scaleY: 1 }] },
    '50%': { transform: [{ scaleY: 0.5 }] },
    to: { transform: [{ scaleY: 1 }] },
  },
  animationDuration: duration.slow,
  animationIterationCount: 'infinite',
};

/** One side of the sound wave: it bounces while the recording plays, and stays still with reduce motion. */
function Wave({ source, playing }: { source: ImageSourcePropType; playing: boolean }) {
  const reduceMotion = useReducedMotion();
  // The view moves, not the image: the animation styles are typed for views.
  return (
    <Animated.View style={playing && !reduceMotion ? moving : undefined}>
      <Image source={source} />
    </Animated.View>
  );
}

/**
 * Escucha y elige: the word is heard and not shown. Its recording plays when the round starts and on each tap of the
 * button; then one tap on a translation answers, and the feedback sheet shows the word.
 */
export function ListenChooseBoard({ round, onAnswer, onComplete, onCannotListen }: BoardProps<ListeningRound>) {
  const { t } = useTranslation();
  const { word } = round;
  // The recording is the question, so it always plays as the round starts (design/DESIGN.md §14).
  const choice = useChoice(word, onAnswer, true);
  const audio = choice.clipFor(word.audio);

  return (
    <ChoiceBoard
      prompt={t('listenChoose.prompt')}
      emblem="headphones"
      word={word}
      options={round.options}
      choice={choice}
      onComplete={onComplete}
      footer={<Button variant="ghost" label={t('listening.cannot')} onPress={onCannotListen} />}
    >
      {audio !== null && (
        <View style={styles.listen}>
          <Wave source={waveLeft} playing={audio.playing} />
          <AudioButton {...audio} large />
          <Wave source={waveRight} playing={audio.playing} />
        </View>
      )}
    </ChoiceBoard>
  );
}

const styles = StyleSheet.create({
  listen: { flexDirection: 'row', alignItems: 'center', gap: space.s4 },
});
