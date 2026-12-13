import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FitText } from '@/ui/fit-text';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { citationPrefix, shownTerm } from '../../vocabulary/word-text';
import { withoutPrefix } from './answer-check';
import { markMisses } from './mark-misses';
import type { TypingRound, TypingState } from './typing-round';

/**
 * What the learner sees once the answer is in: the word with the letters they missed underlined (never color alone),
 * what they typed, and the example sentence.
 */
export function TypedComparison({ round, state }: { round: TypingRound; state: TypingState }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { word, targetLanguage } = round;
  // The word is shown as it is named ("to eat"); the letters missed are looked for in the word itself.
  const prefix = citationPrefix(word);
  const segments =
    state.miss === null
      ? [{ text: word.term, missed: false }]
      : markMisses(word.term, withoutPrefix(state.miss, prefix, targetLanguage), targetLanguage);

  return (
    <View style={styles.comparison}>
      <FitText variant="wordHero" color="primaryText" style={styles.centered} accessibilityLabel={shownTerm(word)}>
        {prefix}
        {segments.map((segment, index) => (
          // Plain nested text, so it takes the size the whole word shrinks to.
          <Text key={index} style={segment.missed ? [styles.missed, { color: colors.wrong }] : undefined}>
            {segment.text}
          </Text>
        ))}
      </FitText>
      {state.miss !== null && (
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {t('typing.youTyped', { answer: state.miss })}
        </ThemedText>
      )}
      {word.example !== null && (
        <View style={styles.example}>
          <ThemedText variant="body" style={styles.centered}>
            {word.example}
          </ThemedText>
          {word.exampleTranslation !== null && (
            <ThemedText variant="body" color="textMuted" style={styles.centered}>
              {word.exampleTranslation}
            </ThemedText>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  comparison: { gap: space.s2 },
  centered: { textAlign: 'center' },
  missed: { textDecorationLine: 'underline' },
  example: { gap: space.s1, marginTop: space.s3 },
});
