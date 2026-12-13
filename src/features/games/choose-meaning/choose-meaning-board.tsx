import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AudioButton } from '@/ui/audio-button';
import { GamePrompt } from '@/ui/game-prompt';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { ChoiceFeedback } from '../choice/choice-feedback';
import { ChoiceOptions } from '../choice/choice-options';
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
    <View style={styles.board}>
      <GamePrompt text={t('chooseMeaning.prompt')} />
      <View style={styles.asked}>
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
      </View>
      <ChoiceOptions options={round.options} correctWordId={word.id} chosen={choice.chosen} onChoose={choice.choose} />
      <ChoiceFeedback word={word} choice={choice} onContinue={onComplete} />
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, gap: space.s6 },
  // The word takes the room between the question and the answers, which stay by the thumb.
  asked: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s2 },
  word: { flexDirection: 'row', alignItems: 'center', gap: space.s4 },
  wordText: { flexShrink: 1, textAlign: 'center' },
});
