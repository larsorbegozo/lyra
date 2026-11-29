import type { StoredWord } from '@/data/word-repository';

import { shownTranslation } from '../../vocabulary/translations';

import { defineGame } from '../game';
import { meaningKey } from '../meaning-key';
import type { RoundContext } from '../game';
import { MIN_PAIRS, pairsPerRound } from './round';
import type { MatchPair } from './round';
import { WordMatchBoard } from './word-match-board';

export interface WordMatchRound {
  pairs: readonly MatchPair[];
}

/**
 * The words in order, leaving out any whose tile would read like an earlier one's: two identical translation tiles could
 * not be told apart.
 */
function distinctTiles(words: readonly StoredWord[]): StoredWord[] {
  const seen = new Set<string>();
  return words.filter((word) => {
    const key = meaningKey(shownTranslation(word));
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const toPair = (word: StoredWord, rated: boolean): MatchPair => ({
  wordId: word.id,
  term: word.term,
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
  const longest = Math.max(0, ...head.map((word) => Math.max(word.term.length, shownTranslation(word).length)));
  const repeat = candidates.findIndex((word, index) => distinctTiles(candidates.slice(0, index + 1)).length <= index);
  return Math.min(pairsPerRound(fontScale, longest), repeat === -1 ? candidates.length : repeat);
}

/** One pair per word, plus unrated filler pairs from `others` when fewer than MIN_PAIRS words are left. */
export function planWordMatchRound(words: readonly StoredWord[], others: readonly StoredWord[]): WordMatchRound {
  const fill = distinctTiles([...words, ...others]).slice(words.length, Math.max(words.length, MIN_PAIRS));
  return { pairs: [...words.map((word) => toPair(word, true)), ...fill.map((word) => toPair(word, false))] };
}

/** Word Match (design/DESIGN.md §14): recognition, used for every kind of item until easier or harder games exist. */
export const wordMatch = defineGame<WordMatchRound>({
  exerciseType: 'word-match',
  recallKind: 'recognition',
  roles: ['new', 'review', 'retry'],
  accepts: () => true,
  roundSize: wordMatchRoundSize,
  planRound: planWordMatchRound,
  Board: WordMatchBoard,
});
