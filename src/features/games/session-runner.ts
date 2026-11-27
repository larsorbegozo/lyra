import { answer, createScheduler } from '@/core/learning';
import type { GameResult } from '@/core/learning';
import { isSessionComplete, planSession, recordAnswer, startSession } from '@/core/session';
import type { FinishedSession, SessionItem, SessionState } from '@/core/session';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { loadCard, loadWordPackInfo, saveAnswer } from '@/data/review-repository';
import { loadSessionCandidates } from '@/data/session-candidates';
import { loadSessionSize } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { saveStudySession } from '@/data/study-session-repository';

export interface SessionRunner {
  /** Plans an Aprender session from what is due and what is new right now, of the learner's session size unless given. */
  begin(size?: number): Promise<SessionState>;
  /**
   * Takes a game's result for one word. The first attempt at a word in the session becomes a review event and an
   * updated card, saved together before the session moves on, so an answer the learner saw confirmed is never lost.
   * A retry after a mistake is practice only: it moves the session forward but stores nothing.
   */
  submit(state: SessionState, result: GameResult): Promise<SessionState>;
  /**
   * Records that the session begun last reached its end, which is what counts the day for the streak. Nothing is recorded
   * for a session with an item left or that stored no answer, and a session is recorded only once. Resolves to what was
   * recorded, or null.
   */
  finish(state: SessionState): Promise<FinishedSession | null>;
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
  /** When the session still to be recorded began; null once it is. */
  let startedAt: Date | null = null;
  return {
    async begin(size) {
      const at = now();
      startedAt = at;
      return startSession(await planNextSession(db, at, size));
    },
    async finish(state) {
      const [wordId] = state.rated;
      const began = startedAt;
      if (began === null || !isSessionComplete(state) || wordId === undefined) return null;
      startedAt = null;
      const at = now();
      const [pack, id] = await Promise.all([loadWordPackInfo(db, wordId), newId(db, at)]);
      const session: FinishedSession = {
        id,
        startedAt: began.toISOString(),
        completedAt: at.toISOString(),
        localDate: localDateOf(at),
        answers: state.rated.size,
        deviceId,
        targetLanguage: pack.targetLanguage,
        learnerLanguage: pack.learnerLanguage,
      };
      await saveStudySession(db, session);
      return session;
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
