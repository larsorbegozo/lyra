import type { StoredWord } from '@/data/word-repository';

import { defineGame } from '../game';
import type { RoundContext } from '../game';
import { MIN_PAIRS, pairsPerRound } from './round';
import type { MatchPair } from './round';
import { WordMatchBoard } from './word-match-board';

export interface WordMatchRound {
  pairs: readonly MatchPair[];
}

const translationOf = (word: StoredWord) => word.translations.join(' / ');

const toPair = (word: StoredWord, rated: boolean): MatchPair => ({
  wordId: word.id,
  term: word.term,
  translation: translationOf(word),
  hint: word.hint,
  rated,
});

/** As many pairs as fit the font size; the longest text among the words that could fit decides (long text, fewer). */
export function wordMatchRoundSize(candidates: readonly StoredWord[], { fontScale }: RoundContext): number {
  const head = candidates.slice(0, pairsPerRound(fontScale, 0));
  const longest = Math.max(0, ...head.map((word) => Math.max(word.term.length, translationOf(word).length)));
  return pairsPerRound(fontScale, longest);
}

/** One pair per word, plus unrated filler pairs from `others` when fewer than MIN_PAIRS words are left. */
export function planWordMatchRound(words: readonly StoredWord[], others: readonly StoredWord[]): WordMatchRound {
  const fill = others.slice(0, Math.max(0, MIN_PAIRS - words.length));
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
