import { StyleSheet, View } from 'react-native';

import type { StoredWord } from '@/data/word-repository';
import { FeedbackSheet } from '@/ui/feedback-sheet';
import { screenGutter, space } from '@/ui/theme';

import { translationOf } from './choice';
import type { Choice } from './use-choice';

interface ChoiceFeedbackProps {
  word: StoredWord;
  choice: Choice;
  onContinue: () => void;
}

/** The feedback sheet of a pick-one game, kept at the bottom of the screen once the learner has answered. */
export function ChoiceFeedback({ word, choice, onContinue }: ChoiceFeedbackProps) {
  if (choice.outcome === null) return null;
  return (
    <View style={styles.sheet}>
      <FeedbackSheet
        outcome={choice.outcome}
        term={word.term}
        translation={translationOf(word)}
        audio={choice.clipFor(word.audio)}
        onContinue={onContinue}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // The sheet runs to the screen's edges, past the padding the screen puts around a game.
  sheet: { marginHorizontal: -screenGutter, marginBottom: -space.s6, marginTop: 'auto' },
});
