import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { AudioButton } from '@/ui/audio-button';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { shownTranslation } from '../../vocabulary/word-text';
import type { BoardProps } from '../game';
import { TypingBoard } from '../typing/typing-board';
import type { TypingRound } from '../typing/typing-round';

/**
 * Escucha y escribe: the word is heard and not shown, and typed. Its meaning is on screen only when another term sounds
 * the same, so what was heard has one right answer.
 */
export function ListenTypeBoard({ round, onAnswer, onComplete, onCannotListen }: BoardProps<TypingRound>) {
  const { t } = useTranslation();
  return (
    <TypingBoard
      round={round}
      onAnswer={onAnswer}
      onComplete={onComplete}
      recording={{ kind: 'question', onCannotListen }}
      otherWordNotice="listenType.soundsAlike"
      prompt={(audio) => (
        <View style={styles.prompt}>
          {audio !== null && <AudioButton {...audio} accessibilityLabel={t('listenType.replay')} large />}
          <ThemedText variant="heading" accessibilityRole="header" style={styles.centered}>
            {t('listenType.prompt')}
          </ThemedText>
          {round.word.soundsLike.length > 0 && (
            <ThemedText variant="body" color="textMuted" style={styles.centered}>
              {shownTranslation(round.word)}
            </ThemedText>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  prompt: { gap: space.s3, alignItems: 'center' },
  centered: { textAlign: 'center' },
});
