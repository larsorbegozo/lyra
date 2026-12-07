import { deferItem, isSessionComplete, mixSession, planRepaso, planSession as plan, recordAnswer, REPASO_SIZE, RETRY_GAP, sessionProgress, startSession } from './session';
import type { SessionCandidates, SessionItem } from './session';

const ids = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);
const words = (items: readonly SessionItem[]) => items.map((item) => item.wordId);
/** `n` new words, numbered from 1, all of one group. */
const fresh = (prefix: string, n: number, groupId: string | null = 'g1') =>
  ids(prefix, n).map((wordId) => ({ wordId, groupId }));

type Optional = 'checkWordIds' | 'nextDayWordIds';
/** A learner has nothing to check and no word waiting for its second day, unless a test says so. */
const planSession = (candidates: Omit<SessionCandidates, Optional> & Partial<Pick<SessionCandidates, Optional>>, size: number) =>
  plan({ checkWordIds: [], nextDayWordIds: [], ...candidates }, size);

describe('planSession', () => {
  it('puts due reviews first, capped at 60% of the session, then new words', () => {
    const plan = planSession({ dueWordIds: ids('due', 30), newWords: fresh('new', 30) }, 20);
    expect(plan).toHaveLength(20);
    expect(plan.filter((item) => item.kind === 'review')).toHaveLength(12);
    expect(words(plan).slice(0, 12)).toEqual(ids('due', 12));
    expect(words(plan).slice(12)).toEqual(ids('new', 8));
    expect(plan.every((item) => !item.retry)).toBe(true);
  });

  it('takes next-day words after the due reviews and before new words', () => {
    const plan = planSession({ dueWordIds: ids('due', 30), nextDayWordIds: ids('next', 3), newWords: fresh('new', 30) }, 10);
    expect(words(plan)).toEqual([...ids('due', 6), ...ids('next', 3), ...ids('new', 1)]);
    expect(plan.slice(0, 9).every((item) => item.kind === 'review')).toBe(true);
  });

  it('leaves no room for new words when the next-day words fill the session', () => {
    const plan = planSession({ dueWordIds: ids('due', 2), nextDayWordIds: ids('next', 30), newWords: fresh('new', 30) }, 10);
    expect(words(plan)).toEqual([...ids('due', 2), ...ids('next', 8)]);
  });

  it('fills with new words when few reviews are due', () => {
    const plan = planSession({ dueWordIds: ids('due', 3), newWords: fresh('new', 30) }, 10);
    expect(words(plan)).toEqual([...ids('due', 3), ...ids('new', 7)]);
  });

  it('fills with more reviews when new words run out', () => {
    const plan = planSession({ dueWordIds: ids('due', 30), newWords: fresh('new', 2) }, 10);
    expect(words(plan)).toEqual([...ids('due', 8), ...ids('new', 2)]);
  });

  it('takes every new word from the chapter of the first one, never mixing in the next chapter', () => {
    const newWords = [...fresh('a', 4, 'c1'), ...fresh('b', 30, 'c2')];
    expect(words(planSession({ dueWordIds: [], newWords }, 10))).toEqual(ids('a', 4));
  });

  it('fills the rest of the session with reviews when the chapter has few words left', () => {
    const newWords = [...fresh('a', 3, 'c1'), ...fresh('b', 30, 'c2')];
    const plan = planSession({ dueWordIds: ids('due', 30), newWords }, 10);
    expect(words(plan)).toEqual([...ids('due', 7), ...ids('a', 3)]);
  });

  it('treats words with no chapter as one chapter, so a pack installed before chapters still works', () => {
    expect(words(planSession({ dueWordIds: [], newWords: fresh('old', 5, null) }, 3))).toEqual(ids('old', 3));
  });

  it('is shorter when there is not enough to study, and empty when there is nothing', () => {
    expect(planSession({ dueWordIds: ids('due', 2), newWords: fresh('new', 1) }, 20)).toHaveLength(3);
    expect(planSession({ dueWordIds: [], newWords: [] }, 20)).toEqual([]);
  });
});

describe('planSession with checks', () => {
  const kinds = (items: readonly SessionItem[], kind: SessionItem['kind']) =>
    words(items.filter((item) => item.kind === kind));

  it('gives checks half of what reviews leave free, and new words the rest', () => {
    const items = planSession({ dueWordIds: ids('due', 2), newWords: fresh('new', 30), checkWordIds: ids('check', 30) }, 10);
    expect(words(items)).toEqual([...ids('due', 2), ...ids('check', 4), ...ids('new', 4)]);
  });

  it('splits a first session of 8 in half', () => {
    const items = planSession({ dueWordIds: [], newWords: fresh('new', 20), checkWordIds: ids('check', 100) }, 8);
    expect(kinds(items, 'check')).toHaveLength(4);
    expect(kinds(items, 'new')).toHaveLength(4);
  });

  it('keeps the review share, checks taking at most half of the rest', () => {
    const items = planSession({ dueWordIds: ids('due', 30), newWords: fresh('new', 30), checkWordIds: ids('check', 30) }, 20);
    expect([kinds(items, 'review').length, kinds(items, 'check').length, kinds(items, 'new').length]).toEqual([12, 4, 4]);
  });

  it('lets checks fill the gap when the chapter runs out of new words, before more reviews', () => {
    const items = planSession({ dueWordIds: ids('due', 30), newWords: fresh('new', 1), checkWordIds: ids('check', 30) }, 20);
    expect([kinds(items, 'review').length, kinds(items, 'check').length, kinds(items, 'new').length]).toEqual([12, 7, 1]);
  });

  it('gives new words the room checks do not need, and reviews what neither fills', () => {
    const few = planSession({ dueWordIds: [], newWords: fresh('new', 30), checkWordIds: ids('check', 2) }, 10);
    expect([kinds(few, 'check').length, kinds(few, 'new').length]).toEqual([2, 8]);
    const empty = planSession({ dueWordIds: ids('due', 30), newWords: [], checkWordIds: ids('check', 1) }, 10);
    expect([kinds(empty, 'review').length, kinds(empty, 'check').length]).toEqual([9, 1]);
  });
});

describe('session queue', () => {
  const plan = planSession({ dueWordIds: [], newWords: fresh('w', 6) }, 6);

  it('removes answered words and counts progress', () => {
    const { state, firstAttempt } = recordAnswer(startSession(plan), 'w1', true);
    expect(firstAttempt).toBe(true);
    expect(words(state.queue)).toEqual(ids('w', 6).slice(1));
    expect(sessionProgress(state)).toBeCloseTo(1 / 6);
  });

  it('brings a wrong word back once, a few items later, as a retry that is not rated again', () => {
    const wrong = recordAnswer(startSession(plan), 'w1', false).state;
    expect(wrong.queue[RETRY_GAP]).toEqual({ wordId: 'w1', kind: 'new', retry: true, purpose: 'study' });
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
    expect(state.queue).toEqual([{ wordId: 'w6', kind: 'new', retry: true, purpose: 'study' }]);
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

describe('deferItem', () => {
  const items: SessionItem[] = ['a', 'b', 'c'].map((wordId) => ({ wordId, kind: 'review', retry: false, purpose: 'study' }));

  it('moves the word to the end without counting an answer or rating it', () => {
    const state = deferItem(startSession(items), 'a');
    expect(state.queue.map((item) => item.wordId)).toEqual(['b', 'c', 'a']);
    expect([state.answered, state.firstAnswered.size]).toEqual([0, 0]);
  });

  it('refuses a word that is not queued', () => {
    expect(() => deferItem(startSession(items), 'z')).toThrow('not waiting');
  });
});

describe('planRepaso', () => {
  const taught = (wordId: string, retrievability: number, waiting = false, lastAnsweredAt = '2026-01-01T10:00:00.000Z') => ({
    wordId,
    retrievability,
    waiting,
    weak: false,
    lastAnsweredAt,
  });
  const weak = (...args: Parameters<typeof taught>) => ({ ...taught(...args), weak: true });

  it('asks the waiting words first, then the rest, most likely forgotten first between equals', () => {
    const items = planRepaso([taught('fresh', 0.99), taught('faded', 0.4), taught('due', 0.9, true), taught('overdue', 0.5, true)]);
    expect(words(items)).toEqual(['overdue', 'due', 'faded', 'fresh']);
  });

  it('rates only the waiting words, and asks every word as a review', () => {
    const items = planRepaso([taught('due', 0.9, true), taught('fresh', 0.99)]);
    expect(items.map((item) => [item.kind, item.purpose, item.retry])).toEqual([
      ['review', 'study', false],
      ['review', 'unrated', false],
    ]);
  });

  it('asks the longest unseen words first after the waiting ones, so another round brings other words', () => {
    const later = '2026-01-02T10:00:00.000Z';
    const items = planRepaso([taught('practised', 0.3, false, later), taught('rested', 0.9), taught('due', 0.95, true, later)]);
    expect(words(items)).toEqual(['due', 'rested', 'practised']);
  });

  it('asks the weak words after the waiting ones and before the rest, even when seen more recently', () => {
    const later = '2026-01-02T10:00:00.000Z';
    const items = planRepaso([
      taught('solid', 0.5),
      weak('weak-recent', 0.9, false, later),
      weak('weak-rested', 0.95),
      taught('due', 0.99, true, later),
    ]);
    expect(words(items)).toEqual(['due', 'weak-rested', 'weak-recent', 'solid']);
  });

  it('rotates the weak words between rounds, most likely forgotten first between equals', () => {
    const later = '2026-01-02T10:00:00.000Z';
    const items = planRepaso([weak('practised', 0.2, false, later), weak('sturdy', 0.9), weak('shaky', 0.4)]);
    expect(words(items)).toEqual(['shaky', 'sturdy', 'practised']);
  });

  it('keeps teaching order between equals and stops at its size', () => {
    const many = ids('w', REPASO_SIZE + 5).map((wordId) => taught(wordId, 0.8));
    expect(words(planRepaso(many))).toEqual(ids('w', REPASO_SIZE));
    expect(planRepaso([])).toEqual([]);
  });

  it('brings a missed practice word back with the same purpose', () => {
    const recorded = recordAnswer(startSession(planRepaso([taught('fresh', 0.99)])), 'fresh', false);
    expect(recorded.purpose).toBe('unrated');
    expect(recorded.state.queue).toEqual([{ wordId: 'fresh', kind: 'review', retry: true, purpose: 'unrated' }]);
  });
});

describe('mixSession', () => {
  const items = planSession({ dueWordIds: ids('due', 6), newWords: fresh('new', 4) }, 10);
  /** Always picks the first place, so every block comes out in a known, different order. */
  const first = () => 0;

  it('mixes each block and keeps reviews before new words, with the same words', () => {
    const mixed = mixSession(items, first);
    expect(words(mixed)).not.toEqual(words(items));
    expect(words(mixed.slice(0, 6)).sort()).toEqual(ids('due', 6));
    expect(words(mixed.slice(6)).sort()).toEqual(ids('new', 4));
  });

  it('keeps the checks in the order they are to be checked', () => {
    const checked = planSession({ dueWordIds: [], newWords: [], checkWordIds: ids('check', 5) }, 5);
    expect(mixSession(checked, first)).toEqual(checked);
  });
});
