import { isSessionComplete, planSession, recordAnswer, RETRY_GAP, sessionProgress, startSession } from './session';
import type { SessionItem } from './session';

const ids = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);
const words = (items: readonly SessionItem[]) => items.map((item) => item.wordId);

describe('planSession', () => {
  it('puts due reviews first, capped at 60% of the session, then new words', () => {
    const plan = planSession({ dueWordIds: ids('due', 30), newWordIds: ids('new', 30) }, 20);
    expect(plan).toHaveLength(20);
    expect(plan.filter((item) => item.kind === 'review')).toHaveLength(12);
    expect(words(plan).slice(0, 12)).toEqual(ids('due', 12));
    expect(words(plan).slice(12)).toEqual(ids('new', 8));
    expect(plan.every((item) => !item.retry)).toBe(true);
  });

  it('fills with new words when few reviews are due', () => {
    const plan = planSession({ dueWordIds: ids('due', 3), newWordIds: ids('new', 30) }, 10);
    expect(words(plan)).toEqual([...ids('due', 3), ...ids('new', 7)]);
  });

  it('fills with more reviews when new words run out', () => {
    const plan = planSession({ dueWordIds: ids('due', 30), newWordIds: ids('new', 2) }, 10);
    expect(words(plan)).toEqual([...ids('due', 8), ...ids('new', 2)]);
  });

  it('is shorter when there is not enough to study, and empty when there is nothing', () => {
    expect(planSession({ dueWordIds: ids('due', 2), newWordIds: ids('new', 1) }, 20)).toHaveLength(3);
    expect(planSession({ dueWordIds: [], newWordIds: [] }, 20)).toEqual([]);
  });
});

describe('session queue', () => {
  const plan = planSession({ dueWordIds: [], newWordIds: ids('w', 6) }, 6);

  it('removes answered words and counts progress', () => {
    const { state, firstAttempt } = recordAnswer(startSession(plan), 'w1', true);
    expect(firstAttempt).toBe(true);
    expect(words(state.queue)).toEqual(ids('w', 6).slice(1));
    expect(sessionProgress(state)).toBeCloseTo(1 / 6);
  });

  it('brings a wrong word back once, a few items later, as a retry that is not rated again', () => {
    const wrong = recordAnswer(startSession(plan), 'w1', false).state;
    expect(wrong.queue[RETRY_GAP]).toEqual({ wordId: 'w1', kind: 'new', retry: true });
    expect(wrong.queue).toHaveLength(6);

    let state = wrong;
    for (const id of ['w2', 'w3', 'w4']) state = recordAnswer(state, id, true).state;
    const retry = recordAnswer(state, 'w1', false);
    expect(retry.firstAttempt).toBe(false);
    expect(retry.state.queue.some((item) => item.wordId === 'w1')).toBe(false);
  });

  it('puts a retry at the end when the session is almost over', () => {
    let state = startSession(plan);
    for (const id of ['w1', 'w2', 'w3', 'w4', 'w5']) state = recordAnswer(state, id, true).state;
    state = recordAnswer(state, 'w6', false).state;
    expect(state.queue).toEqual([{ wordId: 'w6', kind: 'new', retry: true }]);
    expect(isSessionComplete(state)).toBe(false);
    expect(isSessionComplete(recordAnswer(state, 'w6', true).state)).toBe(true);
  });

  it('refuses an answer for a word that is not waiting', () => {
    expect(() => recordAnswer(startSession(plan), 'elsewhere', true)).toThrow('not waiting');
  });

  it('counts an empty session as complete', () => {
    expect(isSessionComplete(startSession([]))).toBe(true);
    expect(sessionProgress(startSession([]))).toBe(1);
  });
});
