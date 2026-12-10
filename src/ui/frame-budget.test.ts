import { GRACE_MS, MAX_STOPS, RETRY_AFTER_MS, freshBudget, stepBudget } from './frame-budget';
import type { BudgetState } from './frame-budget';

/** Plays `ms` of frames of `frameMs` each. */
function run(state: BudgetState, ms: number, frameMs: number): BudgetState {
  let next = state;
  for (let t = 0; t < ms; t += frameMs) next = stepBudget(next, frameMs);
  return next;
}

describe('frame budget', () => {
  it('ignores slow frames during the grace period', () => {
    const state = run(freshBudget(), GRACE_MS - 20, 40);
    expect(state.stopped).toBe(false);
    expect(state.strikes).toBe(0);
  });

  it('keeps a steady 60 fps going', () => {
    expect(run(freshBudget(), 10_000, 16.7).stopped).toBe(false);
  });

  it('forgives one slow second', () => {
    let state = run(freshBudget(), GRACE_MS, 16);
    state = run(state, 1100, 40);
    expect(state.stopped).toBe(false);
    expect(state.strikes).toBe(1);
    state = run(state, 1100, 16);
    expect(state.strikes).toBe(0);
  });

  it('stops after two slow seconds in a row', () => {
    const state = run(freshBudget(), GRACE_MS + 2200, 30);
    expect(state.stopped).toBe(true);
    expect(state.stops).toBe(1);
  });

  it('tries again after a while, and stays stopped after the last chance', () => {
    let state = run(freshBudget(), GRACE_MS + 2200, 30);
    expect(state.stopped).toBe(true);
    state = run(state, RETRY_AFTER_MS + 50, 16);
    expect(state.stopped).toBe(false);
    for (let i = 1; i < MAX_STOPS; i++) {
      state = run(state, GRACE_MS + 2200, 30);
    }
    expect(state.stopped).toBe(true);
    expect(state.stops).toBe(MAX_STOPS);
    expect(run(state, RETRY_AFTER_MS * 3, 16).stopped).toBe(true);
  });

  it('treats a long gap as a suspended app, not a slow frame, and gives grace again', () => {
    let state = run(freshBudget(), GRACE_MS + 1100, 40);
    state = stepBudget(state, 5000);
    expect(state.strikes).toBe(0);
    expect(state.grace).toBe(GRACE_MS);
  });
});
