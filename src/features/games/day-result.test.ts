import { isSessionComplete } from '@/core/session';
import type { SessionState } from '@/core/session';
import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { saveDailyGoal } from '@/data/settings-repository';
import { createTestDatabase } from '@/data/test-database';

import { loadDayResult } from './day-result';
import { openSessionRunner } from './session-runner';
import type { SessionPlan } from './session-runner';

const GOAL = 10;

/** A learner with a daily goal of `GOAL` and a way to play whole sessions, every answer right. */
async function setUp(start: Date) {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, start);
  await saveDailyGoal(db, GOAL, start);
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

describe('day result: daily goal', () => {
  it('is reached by the session whose answers cross it, and by no later one', async () => {
    const { play } = await setUp(new Date(2026, 1, 1, 9, 0));
    expect((await play({ kind: 'aprender', size: GOAL - 4 })).day.goalReached).toBe(false);
    expect((await play({ kind: 'aprender', size: 4 })).day.goalReached).toBe(true);
    expect((await play({ kind: 'aprender', size: 4 })).day.goalReached).toBe(false);
  });

  it('is not claimed again by a Repaso of practice answers, which the goal does not count', async () => {
    const { play } = await setUp(new Date(2026, 1, 1, 9, 0));
    expect((await play({ kind: 'aprender', size: GOAL })).day.goalReached).toBe(true);

    const repaso = await play({ kind: 'repaso', groupId: null });

    // Stored as every first try, practice included.
    expect(repaso.session.answers).toBe(GOAL);
    expect(repaso.day.goalReached).toBe(false);
  });
});
