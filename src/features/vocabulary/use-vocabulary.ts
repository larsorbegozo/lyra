import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { listCards } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords } from '@/data/word-repository';

import { buildEntries } from './word-entries';
import type { WordEntry } from './word-entries';

export type Vocabulary = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; entries: WordEntry[] };

/** Every word with its state, read again each time the screen comes into focus so a finished session shows at once. */
export function useVocabulary(db: SqlDatabase): Vocabulary {
  const [vocabulary, setVocabulary] = useState<Vocabulary>({ status: 'loading' });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      Promise.all([listAllWords(db), listCards(db)]).then(
        ([words, cards]) => {
          if (active) setVocabulary({ status: 'ready', entries: buildEntries(words, cards, new Date()) });
        },
        (error: unknown) => {
          console.error('The words could not be loaded.', error);
          if (active) setVocabulary({ status: 'failed' });
        },
      );
      return () => {
        active = false;
      };
    }, [db]),
  );

  return vocabulary;
}
