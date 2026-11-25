import { learningOrder } from '@/core/constellation';
import { listCards, listReviewEvents } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords, listChapters } from '@/data/word-repository';

import { buildEntries } from '../vocabulary/word-entries';
import { buildSky } from './sky';
import type { Sky } from './sky';

/** The whole sky as it is in the database right now. */
export async function loadSky(db: SqlDatabase): Promise<Sky> {
  const [words, chapters, cards, events] = await Promise.all([
    listAllWords(db),
    listChapters(db),
    listCards(db),
    listReviewEvents(db),
  ]);
  return buildSky(buildEntries(words, cards, new Date()), learningOrder(events), chapters);
}
