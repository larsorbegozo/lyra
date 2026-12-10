import { deferItem, isSessionComplete, mixSession, planRepaso, planSession as plan, recordAnswer, REPASO_SIZE, RETRY_GAP, sessionProgress, startSession } from './session';
import type { SessionCandidates, SessionItem } from './session';

const ids = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);
/** The words of the items, each once: a new word is three items. */
const words = (items: readonly SessionItem[]) => [...new Set(items.map((item) => item.wordId))];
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
    // 8 free items hold two new words (three rounds each); the 2 left over go to more reviews.
    expect(plan).toHaveLength(20);
    expect(plan.filter((item) => item.kind === 'review')).toHaveLength(14);
    expect(words(plan)).toEqual([...ids('due', 14), ...ids('new', 2)]);
    expect(plan.every((item) => !item.retry)).toBe(true);
  });

  it('takes next-day words after the due reviews and before new words', () => {
    const plan = planSession({ dueWordIds: ids('due', 30), nextDayWordIds: ids('next', 3), newWords: fresh('new', 30) }, 20);
    expect(words(plan)).toEqual([...ids('due', 14), ...ids('next', 3), ...ids('new', 1)]);
    expect(plan).toHaveLength(20);
    expect(plan.slice(0, 17).every((item) => item.kind === 'review')).toBe(true);
  });

  it('leaves no room for new words when the next-day words fill the session', () => {
    const plan = planSession({ dueWordIds: ids('due', 2), nextDayWordIds: ids('next', 30), newWords: fresh('new', 30) }, 10);
    expect(words(plan)).toEqual([...ids('due', 2), ...ids('next', 8)]);
  });

  it('fills with new words when few reviews are due', () => {
    const plan = planSession({ dueWordIds: ids('due', 3), newWords: fresh('new', 30) }, 10);
    expect(words(plan)).toEqual([...ids('due', 3), ...ids('new', 2)]);
    expect(plan).toHaveLength(9);
  });

  it('fills with more reviews when new words run out', () => {
    const plan = planSession({ dueWordIds: ids('due', 30), newWords: fresh('new', 2) }, 10);
    expect(words(plan)).toEqual([...ids('due', 7), ...ids('new', 1)]);
  });

  it('takes every new word from the chapter of the first one, never mixing in the next chapter', () => {
    const newWords = [...fresh('a', 4, 'c1'), ...fresh('b', 30, 'c2')];
    expect(words(planSession({ dueWordIds: [], newWords }, 10))).toEqual(ids('a', 3));
  });

  it('fills the rest of the session with reviews when the chapter has few words left', () => {
    const newWords = [...fresh('a', 3, 'c1'), ...fresh('b', 30, 'c2')];
    const plan = planSession({ dueWordIds: ids('due', 30), newWords }, 10);
    expect(words(plan)).toEqual([...ids('due', 7), ...ids('a', 1)]);
  });

  it('treats words with no chapter as one chapter, so a pack installed before chapters still works', () => {
    expect(words(planSession({ dueWordIds: [], newWords: fresh('old', 5, null) }, 6))).toEqual(ids('old', 2));
  });

  it('is shorter when there is not enough to study, and empty when there is nothing', () => {
    expect(planSession({ dueWordIds: ids('due', 2), newWords: fresh('new', 1) }, 20)).toHaveLength(5);
    expect(planSession({ dueWordIds: [], newWords: [] }, 20)).toEqual([]);
  });
});

describe('planSession with checks', () => {
  const kinds = (items: readonly SessionItem[], kind: SessionItem['kind']) =>
    words(items.filter((item) => item.kind === kind));

  it('gives checks half of what reviews leave free, and new words the rest', () => {
    const items = planSession({ dueWordIds: ids('due', 2), newWords: fresh('new', 30), checkWordIds: ids('check', 30) }, 10);
    expect(words(items)).toEqual([...ids('due', 2), ...ids('check', 4), ...ids('new', 1)]);
  });

  it('splits a first session of 8 in half', () => {
    const items = planSession({ dueWordIds: [], newWords: fresh('new', 20), checkWordIds: ids('check', 100) }, 8);
    expect(kinds(items, 'check')).toHaveLength(4);
    expect(kinds(items, 'new')).toHaveLength(1);
  });

  it('keeps the review share, checks taking at most half of the rest', () => {
    const items = planSession({ dueWordIds: ids('due', 30), newWords: fresh('new', 30), checkWordIds: ids('check', 30) }, 20);
    expect([kinds(items, 'review').length, kinds(items, 'check').length, kinds(items, 'new').length]).toEqual([13, 4, 1]);
  });

  it('lets checks fill the gap when the chapter runs out of new words, before more reviews', () => {
    const items = planSession({ dueWordIds: ids('due', 30), newWords: fresh('new', 1), checkWordIds: ids('check', 30) }, 20);
    expect([kinds(items, 'review').length, kinds(items, 'check').length, kinds(items, 'new').length]).toEqual([12, 5, 1]);
  });

  it('gives new words the room checks do not need, and reviews what neither fills', () => {
    const few = planSession({ dueWordIds: [], newWords: fresh('new', 30), checkWordIds: ids('check', 2) }, 10);
    expect([kinds(few, 'check').length, kinds(few, 'new').length]).toEqual([2, 2]);
    const empty = planSession({ dueWordIds: ids('due', 30), newWords: [], checkWordIds: ids('check', 1) }, 10);
    expect([kinds(empty, 'review').length, kinds(empty, 'check').length]).toEqual([9, 1]);
  });
});

describe('session queue', () => {
  const plan: SessionItem[] = ids('w', 6).map((wordId) => ({ wordId, kind: 'new', retry: false, purpose: 'study' }));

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
  const items = planSession({ dueWordIds: ids('due', 6), newWords: fresh('new', 2) }, 12);
  /** Always picks the first place, so every block comes out in a known, different order. */
  const first = () => 0;

  it('asks round 1 of every new word, then half the reviews, round 2, the other half, then round 3', () => {
    const mixed = mixSession(items, first);
    expect(mixed).toHaveLength(12);
    expect(mixed.map((item) => item.round ?? 0)).toEqual([1, 1, 0, 0, 0, 2, 2, 0, 0, 0, 3, 3]);
    expect(words(mixed.filter((item) => item.kind === 'review')).sort()).toEqual(ids('due', 6));
    for (const round of [1, 2, 3]) {
      expect(words(mixed.filter((item) => item.round === round)).sort()).toEqual(ids('new', 2));
    }
  });

  it('rates only the last round of a new word', () => {
    const rounds = items.filter((item) => item.kind === 'new');
    expect(rounds.map((item) => [item.round, item.purpose])).toEqual(
      [1, 2, 3].flatMap((round) => ids('new', 2).map(() => [round, round === 3 ? 'study' : 'unrated'])),
    );
  });

  it('puts the checks before the first round and keeps reviews before checks when there are no new words', () => {
    const checks = planSession({ dueWordIds: ids('due', 2), newWords: [], checkWordIds: ids('check', 2) }, 4);
    expect(words(mixSession(checks, first)).slice(2)).toEqual(ids('check', 2));
    const withNew = planSession({ dueWordIds: [], newWords: fresh('new', 2), checkWordIds: ids('check', 2) }, 9);
    expect(words(mixSession(withNew, first)).slice(0, 2)).toEqual(ids('check', 2));
  });

  it('keeps the checks in the order they are to be checked', () => {
    const checked = planSession({ dueWordIds: [], newWords: [], checkWordIds: ids('check', 5) }, 5);
    expect(mixSession(checked, first)).toEqual(checked);
  });
});

describe('a new word asked in three rounds', () => {
  const rounds = (wordId: string) =>
    [1, 2, 3].map((round): SessionItem => ({ wordId, kind: 'new', round: round as 1 | 2 | 3, retry: false, purpose: round === 3 ? 'study' : 'unrated' }));
  const queue = [...rounds('a'), ...rounds('b')].sort((x, y) => x.round! - y.round!);

  it('stores each round once, and reports how the earlier rounds went', () => {
    let state = startSession(queue);
    const one = recordAnswer(state, 'a', true);
    expect([one.firstAttempt, one.purpose, one.earlier]).toEqual([true, 'unrated', 'clean']);
    state = recordAnswer(one.state, 'b', true).state;
    const two = recordAnswer(state, 'a', true);
    expect([two.firstAttempt, two.purpose]).toEqual([true, 'unrated']);
    state = recordAnswer(two.state, 'b', true).state;
    const three = recordAnswer(state, 'a', true);
    expect([three.firstAttempt, three.purpose, three.earlier]).toEqual([true, 'study', 'clean']);
    expect(three.state.firstAnswered.size).toBe(5);
  });

  it('calls the earlier rounds rough after a mistake or a hint, in that word only', () => {
    const wrong = recordAnswer(startSession(queue), 'a', false).state;
    const hinted = recordAnswer(wrong, 'b', true, true).state;
    // a's retry of round 1 is not a first attempt, so it adds nothing; round 2 of each word carries what happened.
    const retry = recordAnswer(hinted, 'a', true);
    expect(retry.firstAttempt).toBe(false);
    const second = recordAnswer(retry.state, 'a', true);
    expect([second.firstAttempt, second.earlier]).toEqual([true, 'rough']);
    expect(recordAnswer(second.state, 'b', true).earlier).toBe('rough');
    expect(recordAnswer(startSession(queue), 'b', true).earlier).toBe('clean');
  });

  it('brings a missed round back before the same word\'s next round', () => {
    const state = recordAnswer(startSession(rounds('a')), 'a', false).state;
    expect(state.queue.map((item) => [item.round, item.retry])).toEqual([[1, true], [2, false], [3, false]]);
  });

  it('defers the rest of a word\'s rounds with the one that cannot be asked', () => {
    const state = deferItem(startSession(queue), 'a');
    expect(state.queue.slice(-3).map((item) => [item.wordId, item.round])).toEqual([['a', 1], ['a', 2], ['a', 3]]);
  });
});
