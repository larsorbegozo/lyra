import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { StoredWord } from '@/data/word-repository';
import { GamePrompt } from '@/ui/game-prompt';
import type { Emblem } from '@/ui/game-prompt';
import { space } from '@/ui/theme';

import { ChoiceFeedback } from './choice-feedback';
import { ChoiceOptions } from './choice-options';
import type { ChoiceOption } from './choice';
import type { Choice } from './use-choice';

interface ChoiceBoardProps {
  prompt: string;
  emblem?: Emblem;
  /** Under the answers until one is given, such as "Ahora no puedo escuchar". */
  footer?: ReactNode;
  word: StoredWord;
  options: readonly ChoiceOption[];
  choice: Choice;
  onComplete: () => void;
  /** What is asked about, shown in the middle of the room above the answers. */
  children: ReactNode;
}

/**
 * The layout of a pick-one game (design/DESIGN.md §14, Pixel look of the games): the question, what it asks about, the
 * answers by the thumb and the feedback sheet under them.
 */
export function ChoiceBoard({ prompt, emblem, footer, word, options, choice, onComplete, children }: ChoiceBoardProps) {
  return (
    <View style={styles.board}>
      <GamePrompt text={prompt} emblem={emblem} />
      <View style={styles.asked}>{children}</View>
      <ChoiceOptions options={options} correctWordId={word.id} chosen={choice.chosen} onChoose={choice.choose} />
      <ChoiceFeedback word={word} choice={choice} onContinue={onComplete}>
        {footer}
      </ChoiceFeedback>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { flex: 1, gap: space.s6 },
  // What is asked takes the room between the question and the answers.
  asked: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.s2 },
});
