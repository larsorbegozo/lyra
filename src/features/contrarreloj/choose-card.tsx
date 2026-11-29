import { StyleSheet, View } from 'react-native';

import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { ChoiceOptions } from '../games/choice/choice-options';
import type { BoardProps } from '../games/game';
import { shownTerm } from '../vocabulary/word-text';
import type { ChooseQuestion } from './question';
import { useCardAnswer } from './use-card-answer';

type ChooseCardProps = { question: ChooseQuestion } & Pick<BoardProps<unknown>, 'onAnswer' | 'onComplete'>;

/** Elige entre 4: Elige el significado against the clock, with no sheet and no recording. The first tap answers. */
export function ChooseCard({ question: { word, options }, onAnswer, onComplete }: ChooseCardProps) {
  const { given, answer } = useCardAnswer<string>(word.id, { onAnswer, onComplete });

  return (
    <View style={styles.block}>
      <View style={styles.word}>
        <ThemedText variant="wordHero" accessibilityRole="header" style={styles.centered}>
          {shownTerm(word)}
        </ThemedText>
        {word.hint !== null && (
          <ThemedText variant="body" color="textMuted" style={styles.centered}>
            {word.hint}
          </ThemedText>
        )}
      </View>
      <ChoiceOptions
        options={options}
        correctWordId={word.id}
        chosen={given?.value ?? null}
        onChoose={(optionWordId) => answer(optionWordId, optionWordId === word.id)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { flexGrow: 1, gap: space.s6 },
  word: { flexGrow: 1, justifyContent: 'center', gap: space.s2 },
  centered: { textAlign: 'center' },
});
