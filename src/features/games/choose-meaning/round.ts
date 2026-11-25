// Elige el significado (design/DESIGN.md §14): the rules of one round as plain data, free of React so every rule is
// unit-tested. One word, a handful of translations, exactly one of them right.

import type { StoredWord } from '@/data/word-repository';

import { shuffle } from '../shuffle';

/** Tiles on screen: the right translation and up to three others. */
export const OPTION_COUNT = 4;

export interface MeaningOption {
  /** The word this translation belongs to; the right option is the one whose id is the round's word. */
  wordId: string;
  text: string;
}

export interface MeaningRound {
  word: StoredWord;
  /** In the order shown. Never empty; the right one is always in it. */
  options: readonly MeaningOption[];
}

export const translationOf = (word: StoredWord): string => word.translations.join(' / ');

const normalized = (text: string): string => text.trim().toLocaleLowerCase();

/**
 * The right translation among translations of other words. A distractor never shares a translation with the right
 * answer (a synonym would make two tiles right) and no two tiles read the same. With too few other words, fewer tiles.
 */
export function planMeaningRound(
  word: StoredWord,
  others: readonly StoredWord[],
  random: () => number = Math.random,
): MeaningRound {
  const taken = new Set(word.translations.map(normalized));
  const distractors: MeaningOption[] = [];
  for (const other of shuffle(others, random)) {
    if (distractors.length === OPTION_COUNT - 1) break;
    if (other.id === word.id || other.translations.some((text) => taken.has(normalized(text)))) continue;
    other.translations.forEach((text) => taken.add(normalized(text)));
    distractors.push({ wordId: other.id, text: translationOf(other) });
  }
  return { word, options: shuffle([{ wordId: word.id, text: translationOf(word) }, ...distractors], random) };
}

export type OptionStatus = 'idle' | 'correct' | 'wrong' | 'disabled';

/**
 * How each tile looks once `chosen` (the option's word id, or null before the learner has tapped) is known. The right
 * tile is always revealed; a wrong choice shows its X; the rest dim.
 */
export function optionStatus(round: MeaningRound, option: MeaningOption, chosen: string | null): OptionStatus {
  if (chosen === null) return 'idle';
  if (option.wordId === round.word.id) return 'correct';
  return option.wordId === chosen ? 'wrong' : 'disabled';
}
