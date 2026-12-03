// Elige la palabra (design/DESIGN.md §14): what a word means, said in the learner's language, and terms to pick from.
// Plain data, free of React, so every rule is unit-tested.

import type { StoredWord } from '@/data/word-repository';
import { shownTerm } from '@/features/vocabulary/word-text';

import { planChoiceOptions } from '../choice/choice';
import type { ChoiceOption } from '../choice/choice';

export interface DefinitionRound {
  word: StoredWord;
  definition: string;
  options: readonly ChoiceOption[];
}

export function planDefinitionRound(
  word: StoredWord,
  others: readonly StoredWord[],
  random?: () => number,
): DefinitionRound {
  if (word.definition === null) throw new Error(`"${word.id}" has no definition, so it cannot be asked by it.`);
  return { word, definition: word.definition, options: planChoiceOptions(word, others, shownTerm, random) };
}
