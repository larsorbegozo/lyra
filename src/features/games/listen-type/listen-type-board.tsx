import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GamePrompt } from '@/ui/game-prompt';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { shownTranslation } from '../../vocabulary/word-text';
import type { BoardProps } from '../game';
import { ListeningDisc } from '../listening-disc';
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
          <GamePrompt emblem="headphones" text={t('listenType.prompt')} />
          {audio !== null && <ListeningDisc audio={audio} accessibilityLabel={t('listenType.replay')} />}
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
  prompt: { gap: space.s3 },
  centered: { textAlign: 'center' },
});
