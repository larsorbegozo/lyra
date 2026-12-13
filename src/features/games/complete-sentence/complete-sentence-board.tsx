import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AudioButton } from '@/ui/audio-button';
import { ThemedText } from '@/ui/themed-text';

import { ChoiceBoard } from '../choice/choice-board';
import { useChoice } from '../choice/use-choice';
import type { BoardProps } from '../game';
import type { CompleteRound } from './round';

/** What the sighted learner sees where the term goes, until they answer. */
const BLANK = '_____';

/**
 * Completa la frase: the example with a blank, its translation as the clue, four terms. The answer is reported on the
 * tap; the blank then fills in with the right term and the sentence can be listened to (never before, it would give the
 * answer away).
 */
export function CompleteSentenceBoard({ round, onAnswer, onComplete }: BoardProps<CompleteRound>) {
  const { t } = useTranslation();
  const { word, before, after } = round;
  const choice = useChoice(word, onAnswer, false);
  const answered = choice.outcome !== null;
  // Hearing the sentence before answering would give the term away.
  const sentenceAudio = answered ? choice.clipFor(word.exampleAudio) : null;
  // The eye sees a line; a screen reader hears "espacio en blanco" until the answer is in.
  const blank = answered ? word.term : BLANK;
  const spoken = answered ? undefined : `${before}${t('completeSentence.blank')}${after}`;

  return (
    <ChoiceBoard
      prompt={t('completeSentence.prompt')}
      word={word}
      options={round.options}
      choice={choice}
      onComplete={onComplete}
    >
      <ThemedText variant="sentence" color="headword" style={styles.centered} accessibilityLabel={spoken}>
        {before}
        <ThemedText variant="sentence" color={choice.outcome === 'wrong' ? 'wrong' : 'primaryText'}>
          {blank}
        </ThemedText>
        {after}
      </ThemedText>
      <ThemedText variant="bodyStrong" color="textMuted" style={styles.centered}>
        {round.translation}
      </ThemedText>
      {sentenceAudio !== null && <AudioButton {...sentenceAudio} accessibilityLabel={t('audio.listenExample')} />}
    </ChoiceBoard>
  );
}

const styles = StyleSheet.create({ centered: { textAlign: 'center' } });
