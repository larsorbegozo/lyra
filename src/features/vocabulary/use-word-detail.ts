import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import type { CardState, ReviewEvent } from '@/core/learning';
import { listWordEvents, loadCard } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { getWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';

/** How many of a word's latest answers its history shows. */
export const HISTORY_LIMIT = 30;

export type WordDetail =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'missing' }
  | { status: 'ready'; word: StoredWord; card: CardState | null; history: ReviewEvent[] };

/** One word with its card and its latest answers, read again each time the screen comes into focus. */
export function useWordDetail(db: SqlDatabase, wordId: string): WordDetail {
  const [detail, setDetail] = useState<WordDetail>({ status: 'loading' });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([getWords(db, [wordId]), loadCard(db, wordId), listWordEvents(db, wordId, HISTORY_LIMIT)]).then(
        ([words, card, history]) => {
          if (!active) return;
          const word = words.get(wordId);
          setDetail(word === undefined ? { status: 'missing' } : { status: 'ready', word, card, history });
        },
        (error: unknown) => {
          console.error('The word could not be loaded.', error);
          if (active) setDetail({ status: 'failed' });
        },
      );
      return () => {
        active = false;
      };
    }, [db, wordId]),
  );

  return detail;
}
