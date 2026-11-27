import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AudioButton } from '@/ui/audio-button';
import { Button } from '@/ui/button';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { ChoiceFeedback } from '../choice/choice-feedback';
import { ChoiceOptions } from '../choice/choice-options';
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
    <View style={styles.board}>
      <ThemedText variant="heading" accessibilityRole="header">
        {t('listenChoose.prompt')}
      </ThemedText>
      <View style={styles.listen}>{audio !== null && <AudioButton {...audio} large />}</View>
      <ChoiceOptions options={round.options} correctWordId={word.id} chosen={choice.chosen} onChoose={choice.choose} />
      {choice.outcome === null && <Button variant="ghost" label={t('listenChoose.cannot')} onPress={onCannotListen} />}
      <ChoiceFeedback word={word} choice={choice} onContinue={onComplete} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, gap: space.s6 },
  listen: { alignItems: 'center' },
});
