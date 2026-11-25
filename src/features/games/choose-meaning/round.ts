// Elige el significado (design/DESIGN.md §14): one word, a handful of translations, exactly one of them right.

import type { StoredWord } from '@/data/word-repository';

import { planChoiceOptions, translationOf } from '../choice/choice';
import type { ChoiceOption } from '../choice/choice';

export interface MeaningRound {
  word: StoredWord;
  /** In the order shown. Never empty; the right one is always in it. */
  options: readonly ChoiceOption[];
}

export function planMeaningRound(word: StoredWord, others: readonly StoredWord[], random?: () => number): MeaningRound {
  return { word, options: planChoiceOptions(word, others, translationOf, random) };
}
