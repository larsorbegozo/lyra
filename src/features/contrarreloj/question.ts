// What a run asks next, from its seed: the same seed over the same words gives the same run.

import { planPass, runRandom, showsRightTranslation } from '@/core/contrarreloj';
import type { StoredWord } from '@/data/word-repository';

import { pickDistractors, planChoiceOptions } from '../games/choice/choice';
import type { ChoiceOption } from '../games/choice/choice';
import { shownTranslation } from '../vocabulary/word-text';

/**
 * The word at a position of the run, counted from 0: every word is asked once before any is asked again. `words` are the
 * ones the run asks.
 */
export function wordAt(seed: string, words: readonly StoredWord[], position: number): StoredWord {
  const pass = planPass(
    seed,
    words.map((word) => word.id),
    Math.floor(position / words.length),
  );
  const word = words.find((candidate) => candidate.id === pass[position % words.length]);
  if (word === undefined) throw new Error('A run needs words to ask.');
  return word;
}

/** One Sí o no card: a word and a translation that may or may not be its own. */
export interface YesNoQuestion {
  word: StoredWord;
  translation: string;
  isRight: boolean;
}

/** `others` is where a wrong translation comes from. With none to offer, the card shows the right one. */
export function yesNoQuestion(
  seed: string,
  words: readonly StoredWord[],
  others: readonly StoredWord[],
  position: number,
): YesNoQuestion {
  const word = wordAt(seed, words, position);
  const wrong = showsRightTranslation(seed, position)
    ? undefined
    : pickDistractors(word, others, runRandom(seed, 'options', position))[0];
  return { word, translation: shownTranslation(wrong ?? word), isRight: wrong === undefined };
}

/** One Elige entre 4 card: a word and up to four translations, one its own. */
export interface ChooseQuestion {
  word: StoredWord;
  options: ChoiceOption[];
}

export function chooseQuestion(
  seed: string,
  words: readonly StoredWord[],
  others: readonly StoredWord[],
  position: number,
): ChooseQuestion {
  const word = wordAt(seed, words, position);
  return { word, options: planChoiceOptions(word, others, shownTranslation, runRandom(seed, 'options', position)) };
}
