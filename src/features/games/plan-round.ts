import type { SessionState } from '@/core/session';
import type { StoredWord } from '@/data/word-repository';

import { MIN_PAIRS, pairsPerRound } from './word-match/round';
import type { MatchPair } from './word-match/round';

export interface PlannedRound {
  /** New words to introduce on a GameCard before the round (design/DESIGN.md §14), in order. */
  intro: StoredWord[];
  pairs: MatchPair[];
}

const translationOf = (word: StoredWord) => word.translations.join(' / ');

const toPair = (word: StoredWord, rated: boolean): MatchPair => ({
  wordId: word.id,
  term: word.term,
  translation: translationOf(word),
  hint: word.hint,
  rated,
});

/**
 * The next Word Match round from the head of the session queue: as many pairs as fit the font size and text length,
 * an intro card for each new word not yet introduced, and unrated filler pairs when fewer than MIN_PAIRS words are left.
 */
export function planRound(
  session: SessionState,
  words: ReadonlyMap<string, StoredWord>,
  fillers: readonly StoredWord[],
  introduced: ReadonlySet<string>,
  fontScale: number,
): PlannedRound {
  const lookup = (wordId: string) => {
    const word = words.get(wordId);
    if (!word) throw new Error(`Word "${wordId}" was not loaded for this session.`);
    return word;
  };
  // Two steps: the longest text among the words that could fit decides how many actually fit (long text, fewer pairs).
  const head = session.queue.slice(0, pairsPerRound(fontScale, 0));
  const longest = Math.max(
    0,
    ...head.map((item) => Math.max(lookup(item.wordId).term.length, translationOf(lookup(item.wordId)).length)),
  );
  const items = session.queue.slice(0, pairsPerRound(fontScale, longest));

  const inRound = new Set(items.map((item) => item.wordId));
  const fill = fillers.filter((word) => !inRound.has(word.id)).slice(0, Math.max(0, MIN_PAIRS - items.length));

  return {
    intro: items
      .filter((item) => item.kind === 'new' && !item.retry && !introduced.has(item.wordId))
      .map((item) => lookup(item.wordId)),
    pairs: [...items.map((item) => toPair(lookup(item.wordId), true)), ...fill.map((word) => toPair(word, false))],
  };
}
