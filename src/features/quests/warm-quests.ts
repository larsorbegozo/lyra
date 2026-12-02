import { replayInSteps } from '@/core/quests';
import { loadQuestFacts } from '@/data/quest-facts';
import type { SqlDatabase } from '@/data/sql-database';

import { QUEST_GAMES } from './quest-games';
import { sharedScheduler } from './shared-scheduler';

/** How many answers are replayed before the screen gets its turn: a few milliseconds on a mid-range phone. */
const STEP = 20;

const nextTurn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

let started = false;

/**
 * Works out the whole history's cards in the background, once per run of the app, so the results of the first session
 * do not wait for it (design/DESIGN.md §14, Session results). It goes a few answers at a time between frames, so
 * nothing the learner touches waits for it either. Safe to call from anywhere, any number of times.
 */
export function warmQuestHistory(db: SqlDatabase): void {
  if (started) return;
  started = true;
  warm(db).catch((error: unknown) => {
    started = false;
    console.error('The quest history could not be warmed up.', error);
  });
}

async function warm(db: SqlDatabase): Promise<void> {
  const [scheduler, facts] = await Promise.all([sharedScheduler(), loadQuestFacts(db, QUEST_GAMES)]);
  const steps = replayInSteps(scheduler, facts.events, STEP);
  while (!steps.next().done) await nextTurn();
}
