import { planPass, runRandom, showsRightTranslation } from '@/core/contrarreloj';
import type { StoredWord } from '@/data/word-repository';

import { pickDistractors } from '../games/choice/choice';
import { shownTranslation } from '../vocabulary/word-text';

/** One Sí o no card: a word and a translation that may or may not be its own. */
export interface YesNoQuestion {
  /** Its place in the run, from 0. */
  index: number;
  word: StoredWord;
  translation: string;
  isRight: boolean;
}

/**
 * The question at `index` of a run: the same seed over the same words gives the same one. `words` are the ones the run
 * asks; `others` are where a wrong translation comes from. With none to offer, the card shows the right one.
 */
export function yesNoQuestion(
  seed: string,
  words: readonly StoredWord[],
  others: readonly StoredWord[],
  index: number,
): YesNoQuestion {
  const pass = planPass(
    seed,
    words.map((word) => word.id),
    Math.floor(index / words.length),
  );
  const word = words.find((candidate) => candidate.id === pass[index % words.length]);
  if (word === undefined) throw new Error('A run needs words to ask.');
  const wrong = showsRightTranslation(seed, index)
    ? undefined
    : pickDistractors(word, others, runRandom(seed, 'options', index))[0];
  return { index, word, translation: shownTranslation(wrong ?? word), isRight: wrong === undefined };
}
