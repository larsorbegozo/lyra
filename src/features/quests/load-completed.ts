import { newlyCompleted, questHistory } from '@/core/quests';
import type { Completed } from '@/core/quests';
import type { FinishedSession } from '@/core/session';
import { loadQuestFacts } from '@/data/quest-facts';
import type { SqlDatabase } from '@/data/sql-database';

import { QUEST_GAMES } from './quest-games';
import { sharedScheduler } from './shared-scheduler';

/** What this finished session completed: the history with it against the history without it. */
export async function loadCompleted(db: SqlDatabase, session: FinishedSession): Promise<Completed> {
  const [scheduler, facts] = await Promise.all([sharedScheduler(), loadQuestFacts(db, QUEST_GAMES)]);
  // Its answers are the ones this device gave since it began; its row is one entry of its day.
  const events = facts.events.filter(
    (event) => event.deviceId !== session.deviceId || event.answeredAt < session.startedAt,
  );
  const sessionDates = [...facts.sessionDates];
  const row = sessionDates.indexOf(session.localDate);
  if (row !== -1) sessionDates.splice(row, 1);
  return newlyCompleted(
    questHistory(scheduler, { ...facts, events, sessionDates }),
    questHistory(scheduler, facts),
    session.localDate,
  );
}
