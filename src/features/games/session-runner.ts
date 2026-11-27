import { answer, createScheduler } from '@/core/learning';
import type { GameResult } from '@/core/learning';
import { planSession, recordAnswer, startSession } from '@/core/session';
import type { SessionItem, SessionState } from '@/core/session';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { loadCard, loadWordPackInfo, saveAnswer } from '@/data/review-repository';
import { loadSessionCandidates } from '@/data/session-candidates';
import { loadSessionSize } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';

export interface SessionRunner {
  /** Plans an Aprender session from what is due and what is new right now, of the learner's session size unless given. */
  begin(size?: number): Promise<SessionState>;
  /**
   * Takes a game's result for one word. The first attempt at a word in the session becomes a review event and an
   * updated card, saved together before the session moves on, so an answer the learner saw confirmed is never lost.
   * A retry after a mistake is practice only: it moves the session forward but stores nothing.
   */
  submit(state: SessionState, result: GameResult): Promise<SessionState>;
}

/**
 * The items of the next Aprender session, as `begin()` will plan them. Home uses it to say what the session holds, so
 * the card and the session can never disagree.
 */
export async function planNextSession(db: SqlDatabase, now: Date, size?: number): Promise<SessionItem[]> {
  const items = size ?? (await loadSessionSize(db));
  return planSession(await loadSessionCandidates(db, now, items), items);
}

interface RunnerOptions {
  db: SqlDatabase;
  /** The current time; injected so tests control "now". */
  now: () => Date;
}

/** Loads what every answer needs once (the scheduler and this device's id) and returns the runner. */
export async function openSessionRunner({ db, now }: RunnerOptions): Promise<SessionRunner> {
  const [scheduler, deviceId] = await Promise.all([createScheduler(), getDeviceId(db, now())]);
  return {
    async begin(size) {
      return startSession(await planNextSession(db, now(), size));
    },
    async submit(state, result) {
      const at = now();
      const recorded = recordAnswer(state, result.wordId, result.correct);
      if (recorded.firstAttempt) {
        const [card, pack, eventId] = await Promise.all([
          loadCard(db, result.wordId),
          loadWordPackInfo(db, result.wordId),
          newId(db, at),
        ]);
        const next = answer(scheduler, card, result, { eventId, at, localDate: localDateOf(at), deviceId, ...pack });
        await saveAnswer(db, next.event, next.card);
      }
      return recorded.state;
    },
  };
}
