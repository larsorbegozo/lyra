import { learningOrder } from '@/core/constellation';
import { loadPlacement } from '@/data/placement-repository';
import { listCards, listReviewEvents } from '@/data/review-repository';
import { loadCheckWordIds, QUICK_CHECK_EXERCISE } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords, listChapterGroups, listChapters } from '@/data/word-repository';

import { buildEntries } from '../vocabulary/word-entries';
import { buildSky } from './sky';
import type { Sky } from './sky';

/** The whole sky as it is in the database right now. */
export async function loadSky(db: SqlDatabase): Promise<Sky> {
  const [words, chapters, chapterGroups, cards, events, checks] = await Promise.all([
    listAllWords(db),
    listChapters(db),
    listChapterGroups(db),
    listCards(db),
    listReviewEvents(db),
    loadCheckWordIds(db),
  ]);
  const placement = words[0] === undefined ? null : await loadPlacement(db, words[0].packId);
  const learned = learningOrder(events);
  // A placed learner works from the start chapter on: neither a quick check, which jumps back to earlier chapters, nor
  // what was learned before the placement moves them.
  const aside = new Set(
    events
      .filter(
        (event) =>
          event.exerciseType === QUICK_CHECK_EXERCISE ||
          (placement !== null && event.rating !== null && event.answeredAt < placement.decidedAt),
      )
      .map((event) => event.wordId),
  );
  return buildSky(
    buildEntries(words, cards, new Date(), checks),
    learned,
    chapters,
    { taught: learned.filter((wordId) => !aside.has(wordId)), startChapterId: placement?.startChapterId ?? null },
    chapterGroups,
  );
}
