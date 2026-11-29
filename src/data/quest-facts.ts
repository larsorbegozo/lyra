import type { QuestFacts } from '@/core/quests';

import { loadPackParts } from './part-unlock-repository';
import { listReviewEvents } from './review-repository';
import type { SqlDatabase } from './sql-database';
import { listSessionDates } from './study-session-repository';
import { listPackLanguages } from './word-repository';

/** Everything quests are worked out from (docs/ARCHITECTURE.md, Misiones). `games` are the registry's exercise types. */
export async function loadQuestFacts(db: SqlDatabase, games: readonly string[]): Promise<QuestFacts> {
  const [events, sessionDates, installed] = await Promise.all([
    listReviewEvents(db),
    listSessionDates(db),
    listPackLanguages(db),
  ]);
  const packs = await Promise.all(installed.map((pack) => loadPackParts(db, pack.packId)));
  return { events, sessionDates, packs, games };
}
