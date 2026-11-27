import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AudioButton } from '@/ui/audio-button';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { ChoiceFeedback } from '../choice/choice-feedback';
import { ChoiceOptions } from '../choice/choice-options';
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
    <View style={styles.board}>
      <View style={styles.prompt}>
        <ThemedText variant="heading">{t('completeSentence.prompt')}</ThemedText>
        <View style={styles.sentenceRow}>
          <ThemedText variant="title" style={styles.sentence} accessibilityLabel={spoken}>
            {before}
            <ThemedText variant="title" color={choice.outcome === 'wrong' ? 'wrong' : 'primaryText'}>
              {blank}
            </ThemedText>
            {after}
          </ThemedText>
          {sentenceAudio !== null && <AudioButton {...sentenceAudio} accessibilityLabel={t('audio.listenExample')} />}
        </View>
        <ThemedText variant="body" color="textMuted">
          {round.translation}
        </ThemedText>
      </View>
      <ChoiceOptions options={round.options} correctWordId={word.id} chosen={choice.chosen} onChoose={choice.choose} />
      <ChoiceFeedback word={word} choice={choice} onContinue={onComplete} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, gap: space.s6 },
  prompt: { gap: space.s4 },
  sentenceRow: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  sentence: { flex: 1 },
});
