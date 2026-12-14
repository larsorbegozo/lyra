import type { CardState, ReviewEvent } from '../learning';
import { accuracy, activityByDate, countByState, retention, streakMoment, streaks, studyAnswersOn, weekActivity, weekOf } from './stats';

let counter = 0;
const event = (
  wordId: string,
  correct: boolean,
  answeredAt: string,
  localDate = answeredAt.slice(0, 10),
): ReviewEvent => {
  counter += 1;
  return {
    id: `e${String(counter).padStart(4, '0')}`,
    wordId,
    exerciseType: 'choose-meaning',
    rating: correct ? 'good' : 'again',
    correct,
    hintsUsed: 0,
    responseTimeMs: 900,
    answeredAt,
    localDate,
    deviceId: 'd',
    targetLanguage: 'en',
    learnerLanguage: 'es',
    packVersion: 1,
  };
};

describe('accuracy', () => {
  it('is the share of right answers, and null without answers', () => {
    expect(accuracy([])).toEqual({ correct: 0, total: 0, rate: null });
    const events = [event('a', true, '2026-01-01T10:00:00Z'), event('b', false, '2026-01-01T10:01:00Z')];
    expect(accuracy(events)).toEqual({ correct: 1, total: 2, rate: 0.5 });
  });
});

const placement = (wordId: string, correct: boolean, answeredAt: string): ReviewEvent => ({
  ...event(wordId, correct, answeredAt),
  exerciseType: 'placement-test',
  rating: null,
});

/** A round of a new word that does not rate: stored like any answer, without a rating. */
const unrated = (wordId: string, answeredAt: string): ReviewEvent => ({ ...event(wordId, true, answeredAt), rating: null });

describe('streakMoment', () => {
  const dates = (...list: string[]) => new Set(list);

  it('tells the first day ever from day 1 after a lost streak', () => {
    expect(streakMoment(dates(), '2026-01-10')).toEqual({ kind: 'first', days: 1 });
    expect(streakMoment(dates('2026-01-01', '2026-01-02', '2026-01-03'), '2026-01-10')).toEqual({
      kind: 'again',
      days: 1,
      best: 3,
    });
  });

  it('names a milestone only for the session that reaches it', () => {
    const six = dates('2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04', '2026-01-05', '2026-01-06');
    expect(streakMoment(six, '2026-01-07')).toEqual({ kind: 'milestone', days: 7 });
    expect(streakMoment(new Set([...six, '2026-01-07']), '2026-01-07')).toEqual({ kind: 'ongoing', days: 7 });
    expect(streakMoment(six, '2026-01-06')).toEqual({ kind: 'ongoing', days: 6 });
  });
});

describe('weekOf', () => {
  it('runs Monday to Sunday and marks counted, missed, pending and future days', () => {
    // 2026-01-07 is a Wednesday.
    expect(weekOf(new Set(['2026-01-05']), '2026-01-07').map((day) => day.status)).toEqual([
      'counted',
      'missed',
      'pending',
      'future',
      'future',
      'future',
      'future',
    ]);
  });

  it('counts each day of a streak that began the week before', () => {
    const dates = new Set(['2026-01-04', '2026-01-05', '2026-01-07']);
    expect(weekOf(dates, '2026-01-07').map((day) => day.streak)).toEqual([2, 0, 1, 0, 0, 0, 0]);
  });
});

describe('studyAnswersOn', () => {
  it("counts one date's study answers, leaving placement answers out", () => {
    const events = [
      event('a', true, '2026-01-01T10:00:00Z'),
      event('b', false, '2026-01-01T10:01:00Z'),
      placement('c', true, '2026-01-01T10:02:00Z'),
      event('d', true, '2026-01-02T10:00:00Z'),
    ];
    expect(studyAnswersOn(events, '2026-01-01')).toBe(2);
  });

  it("counts every round of a word taught that day, but not practice of a word taught before", () => {
    const events = [
      unrated('a', '2026-01-01T10:00:00Z'),
      unrated('a', '2026-01-01T10:01:00Z'),
      event('a', true, '2026-01-01T10:02:00Z'),
      unrated('b', '2026-01-02T10:00:00Z'),
      unrated('a', '2026-01-02T10:01:00Z'),
      placement('c', true, '2026-01-02T10:02:00Z'),
    ];
    expect(studyAnswersOn(events, '2026-01-01')).toBe(3);
    expect(studyAnswersOn(events, '2026-01-02')).toBe(0);
  });
});

describe('accuracy', () => {
  it('counts every round of a word taught that day, and leaves placement and older practice out', () => {
    const events = [
      { ...unrated('a', '2026-01-01T10:00:00Z'), correct: false },
      unrated('a', '2026-01-01T10:01:00Z'),
      event('a', true, '2026-01-01T10:02:00Z'),
      { ...unrated('a', '2026-01-02T10:00:00Z'), correct: false },
      placement('c', false, '2026-01-02T10:02:00Z'),
    ];
    expect(accuracy(events)).toEqual(accuracy(events.slice(0, 3)));
    expect(accuracy(events.slice(0, 3))).toMatchObject({ correct: 2, total: 3 });
  });
});

describe('placement answers', () => {
  it('count as activity but not in accuracy or retention', () => {
    const events = [
      placement('a', false, '2026-01-01T09:00:00Z'),
      placement('b', false, '2026-01-01T09:01:00Z'),
      event('a', true, '2026-01-01T10:00:00Z'),
      event('a', true, '2026-01-05T10:00:00Z'),
    ];
    expect(accuracy(events)).toEqual({ correct: 2, total: 2, rate: 1 });
    expect(retention(events)).toEqual({ correct: 1, total: 1, rate: 1 });
    expect(activityByDate(events).get('2026-01-01')).toBe(3);
  });
});

describe('retention', () => {
  it('leaves out the first answer to each word, and counts the later ones', () => {
    const events = [
      event('a', false, '2026-01-01T10:00:00Z'), // first meeting: not counted, even though wrong
      event('a', true, '2026-01-02T10:00:00Z'),
      event('a', false, '2026-01-09T10:00:00Z'),
      event('b', true, '2026-01-02T10:00:00Z'), // first meeting
    ];
    expect(retention(events)).toEqual({ correct: 1, total: 2, rate: 0.5 });
  });

  it('orders events by time, whatever order they come in', () => {
    const later = event('a', false, '2026-01-02T10:00:00Z');
    const first = event('a', true, '2026-01-01T10:00:00Z');
    expect(retention([later, first])).toEqual({ correct: 0, total: 1, rate: 0 });
  });

  it('is null when no word was seen twice', () => {
    expect(retention([event('a', true, '2026-01-01T10:00:00Z')]).rate).toBeNull();
  });
});

describe('activityByDate', () => {
  it('counts answers per local date, by the stored local date and not the UTC timestamp', () => {
    const events = [
      event('a', true, '2026-01-02T02:30:00Z', '2026-01-01'), // evening of the 1st in Buenos Aires
      event('b', true, '2026-01-01T12:00:00Z', '2026-01-01'),
      event('c', true, '2026-01-03T12:00:00Z', '2026-01-03'),
    ];
    expect([...activityByDate(events)]).toEqual([
      ['2026-01-01', 2],
      ['2026-01-03', 1],
    ]);
  });
});

describe('streaks', () => {
  const days = (...dates: string[]) => new Set(dates);

  it('finds the best run and the current one', () => {
    const active = days('2026-11-01', '2026-11-02', '2026-11-03', '2026-11-04', '2026-11-10', '2026-11-11');
    expect(streaks(active, '2026-11-11')).toEqual({ current: 2, best: 4 });
  });

  it('keeps a streak alive through today until today ends without an answer', () => {
    const active = days('2026-11-09', '2026-11-10');
    expect(streaks(active, '2026-11-10')).toEqual({ current: 2, best: 2 });
    expect(streaks(active, '2026-11-11')).toEqual({ current: 2, best: 2 });
    expect(streaks(active, '2026-11-12')).toEqual({ current: 0, best: 2 });
  });

  it('runs across month and year boundaries and has nothing without activity', () => {
    expect(streaks(days('2026-12-30', '2026-12-31', '2027-01-01'), '2027-01-01')).toEqual({ current: 3, best: 3 });
    expect(streaks(days(), '2026-11-11')).toEqual({ current: 0, best: 0 });
  });
});

describe('countByState', () => {
  const card = (wordId: string, phase: CardState['phase'], stability: number): CardState => ({
    wordId,
    phase,
    dueAt: '2026-03-01T00:00:00.000Z',
    lastReviewAt: '2026-01-01T00:00:00.000Z',
    reps: 3,
    lapses: 0,
    memory: {
      stability,
      stabilityFast: stability,
      difficulty: 5,
      scheduledDays: 1,
      learningStep: 0,
      scheduleStatus: 'review',
    },
  });

  it('counts each state, with words that have no card as new', () => {
    const cards = new Map([
      ['b', card('b', 'learning', 1)],
      ['c', card('c', 'review', 10)],
      ['d', card('d', 'review', 100)],
      ['e', card('e', 'review', 200)],
    ]);
    expect(countByState(['a', 'b', 'c', 'd', 'e', 'f'], cards)).toEqual({
      new: 2,
      learning: 1,
      familiar: 1,
      mastered: 2,
    });
  });
});

describe('weekActivity', () => {
  it('counts each day of the week from Monday, the days to come included', () => {
    // 2026-11-25 is a Wednesday.
    const week = weekActivity(new Map([['2026-11-24', 5], ['2026-11-22', 9]]), '2026-11-25');
    expect(week.map((day) => day.date)).toEqual([
      '2026-11-23',
      '2026-11-24',
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
    ]);
    expect(week.map((day) => day.count)).toEqual([0, 5, 0, 0, 0, 0, 0]);
  });
});
