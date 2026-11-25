// Rules shared by the games where the learner picks one of a few options for a word (Elige el significado, Completa la
// frase). Plain data, free of React, so every rule is unit-tested.

import type { StoredWord } from '@/data/word-repository';
import type { AnswerTileState } from '@/ui/answer-tile';

import { shuffle } from '../shuffle';

/** Tiles on screen: the right option and up to three others. */
export const OPTION_COUNT = 4;

export interface ChoiceOption {
  /** The word this option stands for; the right option is the one whose id is the round's word. */
  wordId: string;
  text: string;
}

export const translationOf = (word: StoredWord): string => word.translations.join(' / ');

const normalized = (text: string): string => text.trim().toLocaleLowerCase();

/**
 * Other words to offer next to the right one. A distractor never shares a translation with the answer or with another
 * distractor (a synonym would make two options right), and never has the same term (the options would read the same
 * in a game that shows terms). With too few other words, fewer.
 */
export function pickDistractors(
  word: StoredWord,
  others: readonly StoredWord[],
  random: () => number = Math.random,
): StoredWord[] {
  const translations = new Set(word.translations.map(normalized));
  const terms = new Set([normalized(word.term)]);
  const picked: StoredWord[] = [];
  for (const other of shuffle(others, random)) {
    if (picked.length === OPTION_COUNT - 1) break;
    if (other.id === word.id || terms.has(normalized(other.term))) continue;
    if (other.translations.some((text) => translations.has(normalized(text)))) continue;
    other.translations.forEach((text) => translations.add(normalized(text)));
    terms.add(normalized(other.term));
    picked.push(other);
  }
  return picked;
}

/** The right option among distractors, shuffled. `textOf` is what a tile says for a word. */
export function planChoiceOptions(
  word: StoredWord,
  others: readonly StoredWord[],
  textOf: (word: StoredWord) => string,
  random: () => number = Math.random,
): ChoiceOption[] {
  const options = [word, ...pickDistractors(word, others, random)].map((w) => ({ wordId: w.id, text: textOf(w) }));
  return shuffle(options, random);
}

/**
 * How each tile looks once `chosen` (the option's word id, or null before the learner has tapped) is known. The right
 * tile is always revealed; a wrong choice shows its X; the rest dim.
 */
export function choiceStatus(correctWordId: string, option: ChoiceOption, chosen: string | null): AnswerTileState {
  if (chosen === null) return 'idle';
  if (option.wordId === correctWordId) return 'correct';
  return option.wordId === chosen ? 'wrong' : 'disabled';
}
