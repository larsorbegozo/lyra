import { answer, placementAnswer } from './answer';
import type { AnswerContext } from './answer';
import { replayEvents } from './replay';
import { createScheduler } from './scheduler';
import type { Scheduler } from './scheduler';
import type { CardState, GameResult, ReviewEvent } from './types';

let scheduler: Scheduler;

beforeAll(async () => {
  scheduler = await createScheduler();
});

function result(correct: boolean, overrides: Partial<GameResult> = {}): GameResult {
  return { wordId: 'cat', exerciseType: 'word-match', recallKind: 'recognition', correct, hintsUsed: 0, responseTimeMs: 1200, ...overrides };
}

function context(n: number, at: string): AnswerContext {
  return {
    eventId: `event-${n}`,
    at: new Date(at),
    localDate: at.slice(0, 10),
    deviceId: 'device-a',
    targetLanguage: 'en',
    learnerLanguage: 'es',
    packVersion: 2,
  };
}

describe('answer', () => {
  it('records the game result with the rating from the rating policy and the pack it was answered against', () => {
    const { event } = answer(scheduler, null, result(true, { hintsUsed: 1 }), context(1, '2026-01-01T10:00:00.000Z'));
    expect(event).toEqual({
      id: 'event-1',
      wordId: 'cat',
      exerciseType: 'word-match',
      rating: 'hard',
      correct: true,
      hintsUsed: 1,
      responseTimeMs: 1200,
      answeredAt: '2026-01-01T10:00:00.000Z',
      localDate: '2026-01-01',
      deviceId: 'device-a',
      targetLanguage: 'en',
      learnerLanguage: 'es',
      packVersion: 2,
    });
  });

  it('stores whole, non-negative milliseconds', () => {
    expect(answer(scheduler, null, result(true, { responseTimeMs: 812.6 }), context(1, '2026-01-01T10:00:00.000Z')).event.responseTimeMs).toBe(813);
    expect(answer(scheduler, null, result(true, { responseTimeMs: -5 }), context(1, '2026-01-01T10:00:00.000Z')).event.responseTimeMs).toBe(0);
  });

  it('schedules the next review after the answer', () => {
    const { card } = answer(scheduler, null, result(true), context(1, '2026-01-01T10:00:00.000Z'));
    expect(card.reps).toBe(1);
    expect(Date.parse(card.dueAt)).toBeGreaterThan(Date.parse('2026-01-01T10:00:00.000Z'));
  });

  it('keeps the cached card equal to a replay of the events, answer after answer', () => {
    const answers: [boolean, string][] = [
      [true, '2026-01-01T10:00:00.000Z'],
      [false, '2026-01-02T10:00:00.000Z'],
      [true, '2026-01-02T10:05:00.000Z'],
      [true, '2026-01-06T09:00:00.000Z'],
    ];
    const events: ReviewEvent[] = [];
    let card: CardState | null = null;
    answers.forEach(([correct, at], i) => {
      const next = answer(scheduler, card, result(correct), context(i, at));
      events.push(next.event);
      card = next.card;
    });
    expect(card).toEqual(replayEvents(scheduler, events).get('cat'));
  });

  it('records a placement answer with no rating, and replay gives the word no card', () => {
    const event = placementAnswer(result(true, { exerciseType: 'placement-test' }), context(1, '2026-01-01T10:00:00.000Z'));
    expect(event).toMatchObject({ id: 'event-1', wordId: 'cat', exerciseType: 'placement-test', rating: null, correct: true });
    expect(replayEvents(scheduler, [event]).has('cat')).toBe(false);
  });

  it('leaves the cached card equal to a replay when placement answers are mixed in', () => {
    const first = answer(scheduler, null, result(true), context(1, '2026-01-01T10:00:00.000Z'));
    const probe = placementAnswer(result(false), context(2, '2026-01-02T10:00:00.000Z'));
    const second = answer(scheduler, first.card, result(true), context(3, '2026-01-06T10:00:00.000Z'));
    expect(second.card).toEqual(replayEvents(scheduler, [first.event, probe, second.event]).get('cat'));
  });
});
