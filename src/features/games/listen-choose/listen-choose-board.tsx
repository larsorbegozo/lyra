import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AudioButton } from '@/ui/audio-button';
import { Button } from '@/ui/button';
import { space } from '@/ui/theme';

import waveLeft from '../../../../assets/games/wave-left.png';
import waveRight from '../../../../assets/games/wave-right.png';
import { ChoiceBoard } from '../choice/choice-board';
import { useChoice } from '../choice/use-choice';
import type { BoardProps } from '../game';
import type { ListeningRound } from './round';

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
          <Image source={waveLeft} />
          <AudioButton {...audio} large />
          <Image source={waveRight} />
        </View>
      )}
    </ChoiceBoard>
  );
}

const styles = StyleSheet.create({
  listen: { flexDirection: 'row', alignItems: 'center', gap: space.s4 },
});
