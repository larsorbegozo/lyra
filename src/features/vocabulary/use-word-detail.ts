import { useCallback } from 'react';

import type { CardState, ReviewEvent } from '@/core/learning';
import { listWordEvents, loadCard } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { getWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

/** How many of a word's latest answers its history shows. */
export const HISTORY_LIMIT = 30;

export interface WordDetail {
  word: StoredWord;
  card: CardState | null;
  history: ReviewEvent[];
  /** When this was read, so "is it due" is judged at one moment and never while rendering. */
  loadedAt: Date;
}

/** One word with its card and its latest answers, read again each time the screen comes into focus. Null data: no such word. */
export function useWordDetail(db: SqlDatabase, wordId: string): Loaded<WordDetail | null> {
  const load = useCallback(async () => {
    const [words, card, history] = await Promise.all([
      getWords(db, [wordId]),
      loadCard(db, wordId),
      listWordEvents(db, wordId, HISTORY_LIMIT),
    ]);
    const word = words.get(wordId);
    return word === undefined ? null : { word, card, history, loadedAt: new Date() };
  }, [db, wordId]);
  return useFocusLoad(load, 'The word');
}
