import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ThemedText } from '@/ui/themed-text';

import { ChoiceBoard } from '../choice/choice-board';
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
    <ChoiceBoard
      prompt={t('definitionChoose.prompt')}
      word={word}
      options={round.options}
      choice={choice}
      onComplete={onComplete}
    >
      <ThemedText variant="display" color="headword" style={styles.definition}>
        {round.definition}
      </ThemedText>
    </ChoiceBoard>
  );
}

const styles = StyleSheet.create({ definition: { textAlign: 'center' } });
