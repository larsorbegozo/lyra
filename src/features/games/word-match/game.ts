import type { StoredWord } from '@/data/word-repository';

import { shownTerm, shownTranslation } from '../../vocabulary/word-text';
import { defineGame } from '../game';
import type { RoundContext } from '../game';
import { meaningKey } from '../meaning-key';
import { MIN_PAIRS, pairsPerRound } from './round';
import type { MatchPair } from './round';
import { WordMatchBoard } from './word-match-board';

export interface WordMatchRound {
  pairs: readonly MatchPair[];
}

/** Whether an earlier word's tile would read like this one's: two identical translation tiles cannot be told apart. */
const repeatsTile = (word: StoredWord, earlier: readonly StoredWord[]): boolean =>
  earlier.some((other) => meaningKey(shownTranslation(other)) === meaningKey(shownTranslation(word)));

const toPair = (word: StoredWord, rated: boolean): MatchPair => ({
  wordId: word.id,
  term: shownTerm(word),
  translation: shownTranslation(word),
  hint: word.hint,
  rated,
});

/**
 * As many pairs as fit the font size; the longest text among the words that could fit decides (long text, fewer). The
 * round stops before a word whose tile would repeat one in it, which then waits for the next round.
 */
export function wordMatchRoundSize(candidates: readonly StoredWord[], { fontScale }: RoundContext): number {
  const head = candidates.slice(0, pairsPerRound(fontScale, 0));
  const longest = Math.max(0, ...head.map((word) => Math.max(shownTerm(word).length, shownTranslation(word).length)));
  const repeat = candidates.findIndex((word, index) => repeatsTile(word, candidates.slice(0, index)));
  return Math.min(pairsPerRound(fontScale, longest), repeat === -1 ? candidates.length : repeat);
}

/** One pair per word, plus unrated filler pairs from `others` when fewer than MIN_PAIRS words are left. */
export function planWordMatchRound(words: readonly StoredWord[], others: readonly StoredWord[]): WordMatchRound {
  const fill: StoredWord[] = [];
  for (const other of others) {
    if (words.length + fill.length >= MIN_PAIRS) break;
    if (!repeatsTile(other, [...words, ...fill])) fill.push(other);
  }
  return { pairs: [...words.map((word) => toPair(word, true)), ...fill.map((word) => toPair(word, false))] };
}

/** Word Match (design/DESIGN.md §14): recognition, used for every kind of item until easier or harder games exist. */
export const wordMatch = defineGame<WordMatchRound>({
  exerciseType: 'word-match',
  recallKind: 'recognition',
  roles: ['new-recognize', 'new-context', 'review', 'retry'],
  accepts: () => true,
  roundSize: wordMatchRoundSize,
  planRound: planWordMatchRound,
  Board: WordMatchBoard,
});
