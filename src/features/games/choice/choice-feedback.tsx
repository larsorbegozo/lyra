import type { StoredWord } from '@/data/word-repository';
import { FeedbackSheet } from '@/ui/feedback-sheet';

import { SheetDock } from '../sheet-dock';
import { shownTerm, shownTranslation } from '../../vocabulary/word-text';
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
    <SheetDock>
      <FeedbackSheet
        outcome={choice.outcome}
        term={shownTerm(word)}
        translation={shownTranslation(word)}
        audio={choice.clipFor(word.audio)}
        onContinue={onContinue}
      />
    </SheetDock>
  );
}
