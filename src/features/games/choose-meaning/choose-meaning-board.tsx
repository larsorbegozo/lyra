import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { audioSource } from '@/data/audio-source';
import { useClipPlayer } from '@/features/audio/use-clip-player';
import { AudioButton } from '@/ui/audio-button';
import { FeedbackSheet } from '@/ui/feedback-sheet';
import { screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { BoardProps } from '../game';
import { OptionTile } from './option-tile';
import { optionStatus, translationOf } from './round';
import type { MeaningRound } from './round';

/** Wall-clock milliseconds for the response time. Read in event handlers and initializers only, never while rendering. */
const clock = (): number => Date.now();

/**
 * Elige el significado: the word, four translations, one tap. The answer is reported on the tap; the feedback sheet
 * then names the right one and "Seguir" ends the round.
 */
export function ChooseMeaningBoard({ round, onAnswer, onComplete }: BoardProps<MeaningRound>) {
  const { t } = useTranslation();
  const clips = useClipPlayer();
  const [shownAt] = useState(clock);
  const [chosen, setChosen] = useState<string | null>(null);
  const { word } = round;

  const source = audioSource(word.packId, word.audio);
  const audio = source === null ? null : { onPlay: () => clips.play(source), playing: clips.isPlaying(source) };

  const choose = (wordId: string) => {
    if (chosen !== null) return;
    setChosen(wordId);
    onAnswer({ wordId: word.id, correct: wordId === word.id, hintsUsed: 0, responseTimeMs: clock() - shownAt });
  };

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
      <View style={styles.options}>
        {round.options.map((option) => (
          <OptionTile
            key={option.wordId}
            text={option.text}
            status={optionStatus(round, option, chosen)}
            onPress={() => choose(option.wordId)}
          />
        ))}
      </View>
      {chosen !== null && (
        <View style={styles.sheet}>
          <FeedbackSheet
            outcome={chosen === word.id ? 'correct' : 'wrong'}
            term={word.term}
            translation={translationOf(word)}
            audio={audio}
            onContinue={onComplete}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, gap: space.s6 },
  prompt: { gap: space.s4 },
  word: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  wordText: { flex: 1 },
  options: { gap: space.s3 },
  // The sheet runs to the screen's edges, past the padding the screen puts around a game.
  sheet: { marginHorizontal: -screenGutter, marginBottom: -space.s6, marginTop: 'auto' },
});
