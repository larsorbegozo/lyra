// Escucha y elige (design/DESIGN.md §14): one word heard, a handful of translations, exactly one of them right.

import type { StoredWord } from '@/data/word-repository';

import { shownTranslation } from '../../vocabulary/translations';
import { planChoiceOptions } from '../choice/choice';
import type { ChoiceOption } from '../choice/choice';
import { meaningKey } from '../meaning-key';

export interface ListeningRound {
  word: StoredWord;
  /** In the order shown. Never empty; the right one is always in it. */
  options: readonly ChoiceOption[];
}

/**
 * Only the sound is given, so the meaning of anything that sounds the same is never a wrong option: another sense of
 * the same term, or a term the pack lists as sounding like it. `allWords` is where those are looked up.
 */
export function planListeningRound(
  word: StoredWord,
  others: readonly StoredWord[],
  allWords: readonly StoredWord[],
  random?: () => number,
): ListeningRound {
  const heard = new Set([word.term, ...word.soundsLike].map(meaningKey));
  const soundsTheSame = allWords.filter((other) => heard.has(meaningKey(other.term)));
  return { word, options: planChoiceOptions(word, others, shownTranslation, random, soundsTheSame) };
}
