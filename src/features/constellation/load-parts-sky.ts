import { learningOrder } from '@/core/constellation';
import { loadPackKeys } from '@/data/part-unlock-repository';
import { listCards, listReviewEvents } from '@/data/review-repository';
import { loadCheckWordIds, QUICK_CHECK_EXERCISE } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords, listWordGroups } from '@/data/word-repository';

import { buildEntries } from '../vocabulary/word-entries';
import { buildPartsSky } from './parts-sky';
import type { PartsSky } from './parts-sky';

/** The open parts and the one being studied, as they are in the database right now. */
export async function loadPartsSky(db: SqlDatabase, now: Date): Promise<PartsSky> {
  const [words, titled, cards, events, checks] = await Promise.all([
    listAllWords(db),
    listWordGroups(db),
    listCards(db),
    listReviewEvents(db),
    loadCheckWordIds(db),
  ]);
  const packs = await Promise.all([...new Set(titled.map((group) => group.packId))].map((id) => loadPackKeys(db, id)));
  const titles = new Map(titled.map((group) => [group.id, group.title]));
  const learned = learningOrder(events);
  // A quick check jumps back to words of earlier parts, so it does not say which part is being studied.
  const checked = new Set(events.filter((event) => event.exerciseType === QUICK_CHECK_EXERCISE).map((e) => e.wordId));
  return buildPartsSky({
    groups: packs.flatMap(({ groups }) =>
      groups.flatMap((group) => {
        const title = titles.get(group.id);
        return title === undefined ? [] : [{ id: group.id, title, parts: group.parts }];
      }),
    ),
    openPartIds: new Set(packs.flatMap(({ state }) => [...state.openPartIds])),
    finishedPartIds: new Set(packs.flatMap(({ state }) => [...state.finishedPartIds])),
    entries: buildEntries(words, cards, now, checks),
    learned,
    taught: learned.filter((wordId) => !checked.has(wordId)),
  });
}
