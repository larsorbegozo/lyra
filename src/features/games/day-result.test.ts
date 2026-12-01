import { isSessionComplete } from '@/core/session';
import type { SessionState } from '@/core/session';
import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';

import { loadDayResult } from './day-result';
import { openSessionRunner } from './session-runner';
import type { SessionPlan } from './session-runner';

/** A learner and a way to play whole sessions, every answer right. */
async function setUp(start: Date) {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, start);
  const clock = { at: start };
  const runner = await openSessionRunner({ db, now: () => clock.at });
  const wait = () => {
    clock.at = new Date(clock.at.getTime() + 4000);
  };
  async function play(plan: SessionPlan) {
    wait();
    let state: SessionState = await runner.begin(plan);
    while (!isSessionComplete(state)) {
      wait();
      state = await runner.submit(state, {
        wordId: state.queue[0].wordId,
        exerciseType: 'word-match',
        recallKind: 'recognition',
        correct: true,
        hintsUsed: 0,
        responseTimeMs: 1500,
      });
    }
    const session = await runner.finish(state);
    if (!session) throw new Error('The session was not recorded.');
    return { session, day: await loadDayResult(db, session) };
  }
  return { play };
}

describe('day result: first of the day', () => {
  it('is the first session of a day, and no later one', async () => {
    const { play } = await setUp(new Date(2026, 1, 1, 9, 0));
    expect((await play({ kind: 'aprender', size: 4 })).day.firstOfDay).toBe(true);
    expect((await play({ kind: 'aprender', size: 4 })).day.firstOfDay).toBe(false);
  });

  it('counts a Repaso as a session of the day', async () => {
    const { play } = await setUp(new Date(2026, 1, 1, 9, 0));
    expect((await play({ kind: 'aprender', size: 4 })).day.firstOfDay).toBe(true);
    expect((await play({ kind: 'repaso', groupId: null })).day.firstOfDay).toBe(false);
  });
});
