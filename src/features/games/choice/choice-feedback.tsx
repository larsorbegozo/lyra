import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { StoredWord } from '@/data/word-repository';
import { FeedbackSheet } from '@/ui/feedback-sheet';
import { useTheme } from '@/ui/theme';

import { SheetDock } from '../sheet-dock';
import { shownTerm, shownTranslation } from '../../vocabulary/word-text';
import type { Choice } from './use-choice';

interface ChoiceFeedbackProps {
  word: StoredWord;
  choice: Choice;
  onContinue: () => void;
  /** What holds the sheet's room until the answer. */
  children?: ReactNode;
}

/**
 * The feedback sheet of a pick-one game, kept at the bottom of the screen once the learner has answered. Its room is kept
 * from the start, so the answers stay put when it comes up.
 */
export function ChoiceFeedback({ word, choice, onContinue, children }: ChoiceFeedbackProps) {
  const { size } = useTheme();
  const insets = useSafeAreaInsets();
  // The room sits at the foot of the board, however little is above it, so the sheet comes up from the bottom edge.
  return (
    <View style={{ marginTop: 'auto', minHeight: size.feedbackRoom + insets.bottom }}>
      {choice.outcome === null ? (
        children
      ) : (
        <SheetDock>
          <FeedbackSheet
            outcome={choice.outcome}
            term={shownTerm(word)}
            translation={shownTranslation(word)}
            audio={choice.clipFor(word.audio)}
            onContinue={onContinue}
          />
        </SheetDock>
      )}
    </View>
  );
}
