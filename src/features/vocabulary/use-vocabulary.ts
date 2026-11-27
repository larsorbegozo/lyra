import { useCallback } from 'react';

import { listCards } from '@/data/review-repository';
import { loadCheckWordIds } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords } from '@/data/word-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

import { buildEntries } from './word-entries';
import type { WordEntry } from './word-entries';

/** Every word with its state, read again each time the screen comes into focus so a finished session shows at once. */
export function useVocabulary(db: SqlDatabase): Loaded<WordEntry[]> {
  const load = useCallback(async () => {
    const [words, cards, checks] = await Promise.all([listAllWords(db), listCards(db), loadCheckWordIds(db)]);
    return buildEntries(words, cards, new Date(), checks);
  }, [db]);
  return useFocusLoad(load, 'The words');
}
