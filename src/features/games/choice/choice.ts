// Rules shared by the games where the learner picks one of a few options for a word (Elige el significado, Completa la
// frase). Plain data, free of React, so every rule is unit-tested.

import type { StoredWord } from '@/data/word-repository';
import type { AnswerTileState } from '@/ui/answer-tile';

import { meaningKey } from '../meaning-key';
import { shuffle } from '../shuffle';

/** Tiles on screen: the right option and up to three others. */
export const OPTION_COUNT = 4;

export interface ChoiceOption {
  /** The word this option stands for; the right option is the one whose id is the round's word. */
  wordId: string;
  text: string;
}

export const translationOf = (word: StoredWord): string => word.translations.join(' / ');

/**
 * Other words to offer next to the right one. A distractor never shares a translation with the answer or with another
 * distractor (a synonym would make two options right), and never has the same term (the options would read the same
 * in a game that shows terms). With too few other words, fewer. `alsoRight` are words whose meaning would be a fair
 * answer too (for a game that only plays the word, the ones that sound the same): none of theirs is offered either.
 */
export function pickDistractors(
  word: StoredWord,
  others: readonly StoredWord[],
  random: () => number = Math.random,
  alsoRight: readonly StoredWord[] = [],
): StoredWord[] {
  const right = [word, ...alsoRight];
  const translations = new Set(right.flatMap((w) => w.translations).map(meaningKey));
  const terms = new Set(right.map((w) => meaningKey(w.term)));
  const picked: StoredWord[] = [];
  for (const other of shuffle(others, random)) {
    if (picked.length === OPTION_COUNT - 1) break;
    if (other.id === word.id || terms.has(meaningKey(other.term))) continue;
    if (other.translations.some((text) => translations.has(meaningKey(text)))) continue;
    other.translations.forEach((text) => translations.add(meaningKey(text)));
    terms.add(meaningKey(other.term));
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
  alsoRight: readonly StoredWord[] = [],
): ChoiceOption[] {
  const words = [word, ...pickDistractors(word, others, random, alsoRight)];
  const options = words.map((w) => ({ wordId: w.id, text: textOf(w) }));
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
