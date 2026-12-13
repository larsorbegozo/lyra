import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GamePrompt } from '@/ui/game-prompt';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { shownTranslation } from '../../vocabulary/word-text';
import type { BoardProps } from '../game';
import { TypingBoard } from '../typing/typing-board';
import type { TypingRound } from '../typing/typing-round';

/** Escribe la palabra: the meaning asks for the word; its recording is a hint. */
export function TypeWordBoard({ round, onAnswer, onComplete }: BoardProps<TypingRound>) {
  const { t } = useTranslation();
  const { word } = round;
  return (
    <TypingBoard
      round={round}
      onAnswer={onAnswer}
      onComplete={onComplete}
      recording={{ kind: 'hint' }}
      otherWordNotice="typeWord.otherWord"
      prompt={() => (
        <View style={styles.prompt}>
          <GamePrompt text={t('typeWord.prompt')} />
          <View>
            <ThemedText variant="wordHero" color="headword" accessibilityRole="header" style={styles.centered}>
              {shownTranslation(word)}
            </ThemedText>
            {word.hint !== null && (
              <ThemedText variant="body" color="textMuted" style={styles.centered}>
                {word.hint}
              </ThemedText>
            )}
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  prompt: { gap: space.s3 },
  centered: { textAlign: 'center' },
});
