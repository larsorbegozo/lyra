import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { audioSource } from '@/data/audio-source';
import { AudioButton } from '@/ui/audio-button';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { ChoiceFeedback } from '../choice/choice-feedback';
import { ChoiceOptions } from '../choice/choice-options';
import { useChoice } from '../choice/use-choice';
import type { BoardProps } from '../game';
import type { MeaningRound } from './round';

/**
 * Elige el significado: the word, four translations, one tap. The answer is reported on the tap; the feedback sheet
 * then names the right one and "Seguir" ends the round. When the round asks for it (a quick check), the word's recording
 * plays once as it appears.
 */
export function ChooseMeaningBoard({ round, onAnswer, onComplete, autoplayAudio }: BoardProps<MeaningRound>) {
  const { t } = useTranslation();
  const { word } = round;
  const choice = useChoice(word, onAnswer);
  const audio = choice.clipFor(word.audio);
  const startSource = round.playsWordOnStart && autoplayAudio ? audioSource(word.packId, word.audio) : null;
  const { play } = choice;

  useEffect(() => {
    if (startSource !== null) play(startSource);
  }, [startSource, play]);

  return (
    <View style={styles.board}>
      <View style={styles.prompt}>
        <ThemedText variant="heading">{t('chooseMeaning.prompt')}</ThemedText>
        <View style={styles.word}>
          <View style={styles.wordText}>
            <ThemedText variant="wordHero" accessibilityRole="header">
              {word.term}
            </ThemedText>
            {word.hint !== null && (
              <ThemedText variant="body" color="textMuted">
                {word.hint}
              </ThemedText>
            )}
          </View>
          {audio !== null && <AudioButton {...audio} accessibilityLabel={t('audio.listenTo', { text: word.term })} />}
        </View>
      </View>
      <ChoiceOptions options={round.options} correctWordId={word.id} chosen={choice.chosen} onChoose={choice.choose} />
      <ChoiceFeedback word={word} choice={choice} onContinue={onComplete} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, gap: space.s6 },
  prompt: { gap: space.s4 },
  word: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  wordText: { flex: 1 },
});
