// Completa la frase (design/DESIGN.md §14): the word's example sentence with the word blanked out, and terms to pick
// from. Plain data, free of React, so every rule is unit-tested.

import type { StoredWord } from '@/data/word-repository';

import { planChoiceOptions } from '../choice/choice';
import type { ChoiceOption } from '../choice/choice';

export interface CompleteRound {
  word: StoredWord;
  /** The example sentence around the blank. */
  before: string;
  after: string;
  /** The example's translation: what the sentence means, so a distractor never fits as well as the answer. */
  translation: string;
  options: readonly ChoiceOption[];
}

/** A letter, digit or combining mark (Hindi vowel signs, decomposed accents) of any script: a word never ends on one side of it. */
const WORD_CHARACTER = '[\\p{L}\\p{N}\\p{M}]';

const escapeForRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The example sentence split around the first whole-word, case-insensitive occurrence of the term, or null when the
 * term does not appear as written ("took" does not contain "take"). Whole word means not touching a letter, digit or combining mark
 * of any script, so it works for every language the packs may use.
 */
export function splitExample(example: string, term: string): { before: string; after: string } | null {
  const match = new RegExp(`(?<!${WORD_CHARACTER})${escapeForRegExp(term)}(?!${WORD_CHARACTER})`, 'iu').exec(example);
  if (match === null) return null;
  return { before: example.slice(0, match.index), after: example.slice(match.index + match[0].length) };
}

/** Whether Completa la frase can show this word: it needs an example (and its translation) that contains the term. */
export const canCompleteSentence = (word: StoredWord): boolean =>
  word.example !== null && word.exampleTranslation !== null && splitExample(word.example, word.term) !== null;

export function planCompleteRound(
  word: StoredWord,
  others: readonly StoredWord[],
  random?: () => number,
): CompleteRound {
  const parts = word.example === null ? null : splitExample(word.example, word.term);
  if (parts === null || word.exampleTranslation === null) {
    throw new Error(`"${word.id}" has no example that contains its term, so it cannot be completed.`);
  }
  return {
    word,
    ...parts,
    translation: word.exampleTranslation,
    options: planChoiceOptions(word, others, (option) => option.term, random),
  };
}
