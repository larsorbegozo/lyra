import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { ChoiceFeedback } from '../choice/choice-feedback';
import { ChoiceOptions } from '../choice/choice-options';
import { useChoice } from '../choice/use-choice';
import type { BoardProps } from '../game';
import type { DefinitionRound } from './round';

/**
 * Elige la palabra: a definition and four terms. Nothing says the word or its translation before the answer; the answer
 * is reported on the tap, and the feedback sheet then gives both, with the recording.
 */
export function DefinitionChooseBoard({ round, onAnswer, onComplete }: BoardProps<DefinitionRound>) {
  const { t } = useTranslation();
  const { word } = round;
  const choice = useChoice(word, onAnswer, false);

  return (
    <View style={styles.board}>
      <View style={styles.prompt}>
        <ThemedText variant="heading">{t('definitionChoose.prompt')}</ThemedText>
        <ThemedText variant="title">{round.definition}</ThemedText>
      </View>
      <ChoiceOptions options={round.options} correctWordId={word.id} chosen={choice.chosen} onChoose={choice.choose} />
      <ChoiceFeedback word={word} choice={choice} onContinue={onComplete} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, gap: space.s6 },
  prompt: { gap: space.s4 },
});
