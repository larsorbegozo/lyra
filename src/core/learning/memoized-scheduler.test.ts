import { memoizeScheduler } from './memoized-scheduler';
import { createScheduler } from './scheduler';
import type { Scheduler } from './scheduler';

let plain: Scheduler;
const now = new Date('2026-01-01T10:00:00.000Z');
const later = new Date('2026-01-03T10:00:00.000Z');

beforeAll(async () => {
  plain = await createScheduler();
});

/** The scheduler with a count of how often it really worked something out. */
function counted() {
  const calls = { newCard: 0, review: 0 };
  const scheduler: Scheduler = {
    newCard: (wordId, at) => {
      calls.newCard += 1;
      return plain.newCard(wordId, at);
    },
    review: (card, rating, at) => {
      calls.review += 1;
      return plain.review(card, rating, at);
    },
    retrievability: (card, at) => plain.retrievability(card, at),
  };
  return { calls, scheduler: memoizeScheduler(scheduler) };
}

describe('memoized scheduler', () => {
  it('gives the same cards as the scheduler it wraps', () => {
    const { scheduler } = counted();
    const card = scheduler.review(scheduler.newCard('cat', now), 'good', now);
    expect(card).toEqual(plain.review(plain.newCard('cat', now), 'good', now));
    expect(scheduler.review(card, 'hard', later)).toEqual(
      plain.review(plain.review(plain.newCard('cat', now), 'good', now), 'hard', later),
    );
    expect(scheduler.retrievability(card, later)).toBe(plain.retrievability(card, later));
  });

  it('works a card out once and gives the very same one when asked again, so a second replay is only lookups', () => {
    const { calls, scheduler } = counted();
    const replay = () => scheduler.review(scheduler.review(scheduler.newCard('cat', now), 'good', now), 'good', later);
    const first = replay();
    expect(replay()).toBe(first);
    expect(calls).toEqual({ newCard: 1, review: 2 });
  });

  it('tells apart another rating, another time and another word', () => {
    const { calls, scheduler } = counted();
    const card = scheduler.newCard('cat', now);
    expect(scheduler.review(card, 'good', now)).not.toBe(scheduler.review(card, 'again', now));
    expect(scheduler.review(card, 'good', now)).not.toBe(scheduler.review(card, 'good', later));
    expect(scheduler.newCard('dog', now)).not.toBe(card);
    expect(calls.review).toBe(3);
  });

  it('does not use a result for a card it did not hand out', () => {
    const { calls, scheduler } = counted();
    const stored = structuredClone(scheduler.review(scheduler.newCard('cat', now), 'good', now));
    scheduler.review(stored, 'good', later);
    expect(calls.review).toBe(2);
  });
});
