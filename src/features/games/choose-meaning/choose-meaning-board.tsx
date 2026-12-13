import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AudioButton } from '@/ui/audio-button';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { ChoiceBoard } from '../choice/choice-board';
import { useChoice } from '../choice/use-choice';
import type { BoardProps } from '../game';
import type { MeaningRound } from './round';
import { shownTerm } from '@/features/vocabulary/word-text';

/**
 * Elige el significado: the word, four translations, one tap. The answer is reported on the tap; the feedback sheet
 * then names the right one and "Seguir" ends the round. When the round asks for it (a quick check), the word's recording
 * plays once as it appears.
 */
export function ChooseMeaningBoard({ round, onAnswer, onComplete, autoplayAudio }: BoardProps<MeaningRound>) {
  const { t } = useTranslation();
  const { word } = round;
  const choice = useChoice(word, onAnswer, round.playsWordOnStart && autoplayAudio);
  const audio = choice.clipFor(word.audio);

  return (
    <ChoiceBoard
      prompt={t('chooseMeaning.prompt')}
      word={word}
      options={round.options}
      choice={choice}
      onComplete={onComplete}
    >
      <View style={styles.word}>
        <ThemedText variant="wordHero" color="headword" accessibilityRole="header" style={styles.wordText}>
          {shownTerm(word)}
        </ThemedText>
        {audio !== null && <AudioButton {...audio} accessibilityLabel={t('audio.listenTo', { text: shownTerm(word) })} />}
      </View>
      {word.hint !== null && (
        <ThemedText variant="body" color="textMuted">
          {word.hint}
        </ThemedText>
      )}
    </ChoiceBoard>
  );
}

const styles = StyleSheet.create({
  word: { flexDirection: 'row', alignItems: 'center', gap: space.s4 },
  wordText: { flexShrink: 1, textAlign: 'center' },
});
