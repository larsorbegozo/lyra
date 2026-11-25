import { useCallback } from 'react';

import { learningOrder } from '@/core/constellation';
import { listCards, listReviewEvents } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords, listChapters } from '@/data/word-repository';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

import { buildEntries } from '../vocabulary/word-entries';
import { buildSky } from './sky';
import type { Sky } from './sky';

/** The whole sky, read again each time a screen comes into focus so a finished session shows at once. */
export function useSky(db: SqlDatabase): Loaded<Sky> {
  const load = useCallback(async () => {
    const [words, chapters, cards, events] = await Promise.all([
      listAllWords(db),
      listChapters(db),
      listCards(db),
      listReviewEvents(db),
    ]);
    return buildSky(buildEntries(words, cards, new Date()), learningOrder(events), chapters);
  }, [db]);
  return useFocusLoad(load, 'The sky');
}
