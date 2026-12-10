import { replayEvents } from './replay';
import { createScheduler } from './scheduler';
import type { Scheduler } from './scheduler';
import type { Rating, ReviewEvent } from './types';

let scheduler: Scheduler;

beforeAll(async () => {
  scheduler = await createScheduler();
});

let counter = 0;
function event(wordId: string, rating: Rating | null, answeredAt: string, id?: string): ReviewEvent {
  counter += 1;
  return {
    id: id ?? `0190-${String(counter).padStart(6, '0')}`,
    wordId,
    exerciseType: 'any-game',
    rating,
    correct: rating !== 'again' && rating !== null,
    hintsUsed: rating === 'hard' ? 1 : 0,
    responseTimeMs: 1000,
    answeredAt,
    localDate: answeredAt.slice(0, 10),
    deviceId: 'device-a',
    targetLanguage: 'en',
    learnerLanguage: 'es',
    packVersion: 1,
  };
}

const history: ReviewEvent[] = [
  event('cat', 'good', '2026-01-01T10:00:00.000Z'),
  event('dog', 'again', '2026-01-01T10:01:00.000Z'),
  event('cat', 'easy', '2026-01-03T09:00:00.000Z'),
  event('dog', 'hard', '2026-01-02T09:00:00.000Z'),
  event('dog', 'good', '2026-01-05T09:00:00.000Z'),
  event('cat', 'again', '2026-01-20T09:00:00.000Z'),
];

describe('replayEvents', () => {
  it('schedules the next review in the future and counts reps and lapses', () => {
    const cat = replayEvents(scheduler, history).get('cat');
    expect(cat?.reps).toBe(3);
    expect(cat?.lapses).toBe(1);
    expect(cat?.lastReviewAt).toBe('2026-01-20T09:00:00.000Z');
    expect(Date.parse(cat?.dueAt ?? '')).toBeGreaterThan(Date.parse('2026-01-20T09:00:00.000Z'));
  });

  it('is deterministic: replaying the same events twice gives identical state', () => {
    expect(replayEvents(scheduler, history)).toEqual(replayEvents(scheduler, history));
  });

  it('is deterministic on a second scheduler instance (another device)', async () => {
    const other = await createScheduler();
    expect(replayEvents(other, history)).toEqual(replayEvents(scheduler, history));
  });

  it('does not depend on the order the events arrive in', () => {
    const shuffled = [history[4], history[0], history[5], history[2], history[1], history[3]];
    expect(replayEvents(scheduler, shuffled)).toEqual(replayEvents(scheduler, history));
  });

  it('breaks time ties by event id', () => {
    const a = event('ant', 'good', '2026-02-01T10:00:00.000Z', 'a-1');
    const b = event('ant', 'again', '2026-02-01T10:00:00.000Z', 'a-2');
    expect(replayEvents(scheduler, [b, a])).toEqual(replayEvents(scheduler, [a, b]));
  });

  it('continuing from earlier card state equals one full replay', () => {
    const partial = replayEvents(scheduler, history.slice(0, 3));
    expect(replayEvents(scheduler, history.slice(3), partial)).toEqual(replayEvents(scheduler, history));
  });

  it('keeps one card per word', () => {
    expect([...replayEvents(scheduler, history).keys()].sort()).toEqual(['cat', 'dog']);
  });

  it('uses the stored rating, not the correct flag or the current policy', () => {
    const odd = { ...event('fox', 'again', '2026-03-01T10:00:00.000Z'), correct: true };
    const fox = replayEvents(scheduler, [odd]).get('fox');
    expect(fox?.phase).not.toBe('review');
  });

  it('skips answers with no rating: they create and change no card', () => {
    const placement = [
      event('cat', null, '2026-01-02T08:00:00.000Z'),
      event('owl', null, '2026-01-02T08:01:00.000Z'),
      event('dog', null, '2026-01-04T08:00:00.000Z'),
    ];
    const mixed = replayEvents(scheduler, [...history, ...placement]);
    expect(mixed).toEqual(replayEvents(scheduler, history));
    expect(mixed.has('owl')).toBe(false);
  });

  it('stays deterministic with unrated answers mixed in, on another device and in any order', async () => {
    const mixed = [
      ...history,
      event('cat', null, '2026-01-03T09:00:00.000Z'),
      event('emu', null, '2026-01-01T09:00:00.000Z'),
    ];
    const other = await createScheduler();
    expect(replayEvents(other, [...mixed].reverse())).toEqual(replayEvents(scheduler, mixed));
  });

  it("replays a new word's three rounds like the card the session saved", async () => {
    // Rounds 1 and 2 are unrated; only round 3 schedules the word.
    const rounds = [
      event('fig', null, '2026-02-01T09:00:00.000Z'),
      event('fig', null, '2026-02-01T09:05:00.000Z'),
      event('fig', 'good', '2026-02-01T09:10:00.000Z'),
    ];
    const other = await createScheduler();
    expect(replayEvents(other, [...rounds].reverse())).toEqual(replayEvents(scheduler, rounds));
    expect(replayEvents(scheduler, rounds)).toEqual(replayEvents(scheduler, rounds.slice(2)));
  });
});
