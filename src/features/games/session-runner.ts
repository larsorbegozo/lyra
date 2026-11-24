import { answer } from '@/core/learning';
import type { GameResult, Scheduler } from '@/core/learning';
import { planSession, recordAnswer, startSession } from '@/core/session';
import type { SessionState } from '@/core/session';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { loadCard, loadSessionCandidates, loadWordPackInfo, saveAnswer } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';

/** Items in a session until the learner picks 10 / 20 / 30 in settings (design/DESIGN.md §14). */
export const DEFAULT_SESSION_SIZE = 20;

export interface SessionRunnerDeps {
  db: SqlDatabase;
  scheduler: Scheduler;
  /** The current time; injected so tests control "now". */
  now: () => Date;
}

/** Plans an Aprender session from what is due and what is new right now. */
export async function beginSession({ db, now }: SessionRunnerDeps, size: number = DEFAULT_SESSION_SIZE): Promise<SessionState> {
  const candidates = await loadSessionCandidates(db, now(), size);
  return startSession(planSession(candidates, size));
}

/**
 * Takes a game's result for one word. The first attempt at a word in the session becomes a review event and an
 * updated card, saved together before the session moves on, so a crash never loses an answer the learner saw
 * confirmed. A retry after a mistake is practice only: it moves the session forward but stores nothing.
 */
export async function submitResult(deps: SessionRunnerDeps, state: SessionState, result: GameResult): Promise<SessionState> {
  const { db, scheduler } = deps;
  const at = deps.now();
  const recorded = recordAnswer(state, result.wordId, result.correct);
  if (recorded.firstAttempt) {
    const [card, pack, deviceId, eventId] = await Promise.all([
      loadCard(db, result.wordId),
      loadWordPackInfo(db, result.wordId),
      getDeviceId(db, at),
      newId(db, at),
    ]);
    const next = answer(scheduler, card, result, { eventId, at, localDate: localDateOf(at), deviceId, ...pack });
    await saveAnswer(db, next.event, next.card);
  }
  return recorded.state;
}
