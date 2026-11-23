import { createScheduler } from './scheduler';
import type { Scheduler } from './scheduler';

let scheduler: Scheduler;
const now = new Date('2026-01-01T10:00:00.000Z');

beforeAll(async () => {
  scheduler = await createScheduler();
});

describe('scheduler wrapper', () => {
  it('creates a new card keyed by the word id, due now, never reviewed', () => {
    const card = scheduler.newCard('cat', now);
    expect(card).toMatchObject({ wordId: 'cat', phase: 'new', reps: 0, lapses: 0, lastReviewAt: null });
    expect(card.dueAt).toBe(now.toISOString());
  });

  it('returns plain JSON-safe state that survives a storage round trip', () => {
    const reviewed = scheduler.review(scheduler.newCard('cat', now), 'good', now);
    const stored = JSON.parse(JSON.stringify(reviewed));
    expect(stored).toEqual(reviewed);
    const next = new Date('2026-01-10T10:00:00.000Z');
    expect(scheduler.review(stored, 'good', next)).toEqual(scheduler.review(reviewed, 'good', next));
  });

  it('does not mutate the card it is given', () => {
    const card = scheduler.newCard('cat', now);
    const copy = structuredClone(card);
    scheduler.review(card, 'good', now);
    expect(card).toEqual(copy);
  });

  it('schedules a better rating no sooner than a worse one', () => {
    const fresh = scheduler.newCard('cat', now);
    const due = (r: 'again' | 'hard' | 'good' | 'easy') => Date.parse(scheduler.review(fresh, r, now).dueAt);
    expect(due('again')).toBeLessThanOrEqual(due('hard'));
    expect(due('hard')).toBeLessThanOrEqual(due('good'));
    expect(due('good')).toBeLessThanOrEqual(due('easy'));
  });

  it('counts a lapse when a review card is forgotten', () => {
    let card = scheduler.review(scheduler.newCard('cat', now), 'easy', now);
    card = scheduler.review(card, 'good', new Date('2026-01-20T10:00:00.000Z'));
    const lapsed = scheduler.review(card, 'again', new Date('2026-03-01T10:00:00.000Z'));
    expect(lapsed.lapses).toBe(1);
  });

  it('is not fuzzed: the same input gives the same due date every time', () => {
    const dues = Array.from({ length: 20 }, () => {
      let card = scheduler.review(scheduler.newCard('cat', now), 'good', now);
      card = scheduler.review(card, 'good', new Date('2026-01-10T10:00:00.000Z'));
      return card.dueAt;
    });
    expect(new Set(dues).size).toBe(1);
  });
});
