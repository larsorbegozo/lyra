import type { QuestFacts } from '@/core/quests';

import { listRatedDeckEvents } from './deck-events';
import { loadPackParts } from './part-unlock-repository';
import { listReviewEvents } from './review-repository';
import type { SqlDatabase } from './sql-database';
import { listSessionDates } from './study-session-repository';
import { listPackLanguages } from './word-repository';

/** Everything quests are worked out from (docs/ARCHITECTURE.md, Misiones). `games` are the registry's exercise types. */
export async function loadQuestFacts(db: SqlDatabase, games: readonly string[]): Promise<QuestFacts> {
  const [events, deckEvents, sessionDates, installed] = await Promise.all([
    listReviewEvents(db),
    listRatedDeckEvents(db),
    listSessionDates(db),
    listPackLanguages(db),
  ]);
  const packs = await Promise.all(installed.map((pack) => loadPackParts(db, pack.packId)));
  return { events: [...events, ...deckEvents], sessionDates, packs, games };
}
