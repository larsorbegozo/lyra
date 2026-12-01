import { learningOrder } from '@/core/constellation';
import { listCards, listReviewEvents } from '@/data/review-repository';
import { loadCheckWordIds, QUICK_CHECK_EXERCISE } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords } from '@/data/word-repository';

import { buildEntries } from '../vocabulary/word-entries';
import { loadInstalledPacks } from './load-installed-packs';
import { buildPartsSky } from './parts-sky';
import type { PartsSky } from './parts-sky';

/** The open parts, the one being studied and the keys held, as they are in the database right now. */
export async function loadPartsSky(db: SqlDatabase, now: Date): Promise<PartsSky> {
  const [words, packs, cards, events, checks] = await Promise.all([
    listAllWords(db),
    loadInstalledPacks(db),
    listCards(db),
    listReviewEvents(db),
    loadCheckWordIds(db),
  ]);
  const learned = learningOrder(events);
  // A quick check jumps back to words of earlier parts, so it does not say which part is being studied.
  const checked = new Set(events.filter((event) => event.exerciseType === QUICK_CHECK_EXERCISE).map((e) => e.wordId));
  return buildPartsSky({
    groups: packs.flatMap((pack) => pack.groups),
    openPartIds: new Set(packs.flatMap(({ state }) => [...state.openPartIds])),
    finishedPartIds: new Set(packs.flatMap(({ state }) => [...state.finishedPartIds])),
    toKey: new Map(
      packs.flatMap(({ state }) =>
        state.canEarnKey ? [...state.progress].filter(([partId]) => !state.finishedPartIds.has(partId)) : [],
      ),
    ),
    entries: buildEntries(words, cards, now, checks),
    taught: learned.filter((wordId) => !checked.has(wordId)),
    keys: packs.reduce((sum, { state }) => sum + state.keys, 0),
  });
}
