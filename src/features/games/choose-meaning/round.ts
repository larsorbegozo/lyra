// Elige el significado (design/DESIGN.md §14): one word, a handful of translations, exactly one of them right.

import type { StoredWord } from '@/data/word-repository';

import { shownTranslation } from '../../vocabulary/translations';
import { planChoiceOptions } from '../choice/choice';
import type { ChoiceOption } from '../choice/choice';

export interface MeaningRound {
  word: StoredWord;
  /** In the order shown. Never empty; the right one is always in it. */
  options: readonly ChoiceOption[];
  /**
   * Whether the word's recording plays once by itself when the round appears. Only when the learner has not just heard
   * it: a quick check has no card before it, while a new word's card has already played it (design/DESIGN.md §7).
   */
  playsWordOnStart: boolean;
}

export function planMeaningRound(word: StoredWord, others: readonly StoredWord[], random?: () => number): MeaningRound {
  return { word, options: planChoiceOptions(word, others, shownTranslation, random), playsWordOnStart: false };
}
