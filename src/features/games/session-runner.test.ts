import { createScheduler, replayEvents } from '@/core/learning';
import type { GameResult, Scheduler } from '@/core/learning';
import { isSessionComplete } from '@/core/session';
import type { SessionState } from '@/core/session';
import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { listCards, listReviewEvents } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';

import { beginSession, DEFAULT_SESSION_SIZE, submitResult } from './session-runner';
import type { SessionRunnerDeps } from './session-runner';

let scheduler: Scheduler;

beforeAll(async () => {
  scheduler = await createScheduler();
});

async function setUp(start: string): Promise<{ deps: SessionRunnerDeps; db: SqlDatabase; clock: { at: Date } }> {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  const clock = { at: new Date(start) };
  return { db, clock, deps: { db, scheduler, now: () => clock.at } };
}

const result = (wordId: string, correct: boolean): GameResult => ({
  wordId,
  exerciseType: 'word-match',
  recallKind: 'recognition',
  correct,
  hintsUsed: 0,
  responseTimeMs: 1500,
});

/** Plays a whole session: every third word is wrong on the first try and right on the retry. */
async function play(deps: SessionRunnerDeps, clock: { at: Date }, state: SessionState): Promise<number> {
  let answers = 0;
  let current = state;
  while (!isSessionComplete(current)) {
    const item = current.queue[0];
    const correct = item.retry || answers % 3 !== 2;
    clock.at = new Date(clock.at.getTime() + 4000);
    current = await submitResult(deps, current, result(item.wordId, correct));
    answers += 1;
  }
  return answers;
}

describe('session runner', () => {
  it('runs a 20-item session: one event per word, retries unrated, and every word scheduled', async () => {
    const { deps, db, clock } = await setUp('2026-02-01T09:00:00.000Z');
    const state = await beginSession(deps);
    expect(state.queue).toHaveLength(DEFAULT_SESSION_SIZE);
    expect(state.queue.every((item) => item.kind === 'new')).toBe(true);

    const answers = await play(deps, clock, state);
    expect(answers).toBeGreaterThan(DEFAULT_SESSION_SIZE);

    const events = await listReviewEvents(db);
    expect(events).toHaveLength(DEFAULT_SESSION_SIZE);
    expect(new Set(events.map((event) => event.wordId)).size).toBe(DEFAULT_SESSION_SIZE);
    expect(events.filter((event) => !event.correct).length).toBeGreaterThan(0);
    expect(new Set(events.map((event) => event.deviceId)).size).toBe(1);
    expect(events[0]).toMatchObject({ targetLanguage: 'en', learnerLanguage: 'es', exerciseType: 'word-match' });
    expect(new Set(events.map((event) => event.id)).size).toBe(events.length);

    const cards = await listCards(db);
    expect(cards.size).toBe(DEFAULT_SESSION_SIZE);
    for (const card of cards.values()) {
      expect(Date.parse(card.dueAt)).toBeGreaterThan(Date.parse('2026-02-01T09:00:00.000Z'));
    }
    // The cache is never the source of truth: replaying the stored events gives the same cards.
    expect(replayEvents(scheduler, events)).toEqual(cards);
  });

  it('puts the words that are due first in the next session', async () => {
    const { deps, clock } = await setUp('2026-02-01T09:00:00.000Z');
    await play(deps, clock, await beginSession(deps));

    clock.at = new Date('2026-03-01T09:00:00.000Z');
    const next = await beginSession(deps);
    const reviews = next.queue.filter((item) => item.kind === 'review');
    expect(reviews).toHaveLength(Math.floor(DEFAULT_SESSION_SIZE * 0.6));
    expect(next.queue.slice(0, reviews.length).every((item) => item.kind === 'review')).toBe(true);
  });

  it('stamps the local calendar date, not the UTC one', async () => {
    const { deps, db } = await setUp('2026-02-01T09:00:00.000Z');
    const localEvening = new Date(2026, 1, 1, 23, 30);
    const state = await beginSession(deps, 1);
    await submitResult({ ...deps, now: () => localEvening }, state, result(state.queue[0].wordId, true));
    const [event] = await listReviewEvents(db);
    expect(event.localDate).toBe('2026-02-01');
  });

  it('stores nothing for a word that is not in the session', async () => {
    const { deps, db } = await setUp('2026-02-01T09:00:00.000Z');
    const state = await beginSession(deps, 3);
    await expect(submitResult(deps, state, result('not-in-session', true))).rejects.toThrow('not waiting');
    expect(await listReviewEvents(db)).toEqual([]);
  });
});
