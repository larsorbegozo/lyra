import { learnedTime, planReminders } from './reminder';
import type { ReminderFacts, SessionEnd } from './reminder';

const end = (day: number, hour: number, minute = 0): SessionEnd => ({
  localDate: `2026-01-${String(day).padStart(2, '0')}`,
  minutes: hour * 60 + minute,
});

describe('learnedTime', () => {
  it('says nothing until three days have a session', () => {
    expect(learnedTime([])).toBeNull();
    expect(learnedTime([end(1, 9), end(1, 10), end(2, 9)])).toBeNull();
  });

  it("takes the median of each day's first session, rounded to a quarter of an hour", () => {
    // A long evening counts once, with its first session.
    expect(learnedTime([end(1, 18, 2), end(1, 23), end(1, 23, 30), end(2, 19, 6), end(3, 21)])).toBe(19 * 60);
  });

  it('stays between 08:00 and 22:00, and reads a session after midnight as late', () => {
    expect(learnedTime([end(1, 6), end(2, 6), end(3, 6)])).toBe(8 * 60);
    expect(learnedTime([end(1, 0, 30), end(2, 1), end(3, 23)])).toBe(22 * 60);
  });

  it('looks only at the latest fourteen days', () => {
    const old = Array.from({ length: 10 }, (_, i) => end(i + 1, 9));
    const recent = Array.from({ length: 14 }, (_, i) => end(i + 11, 18));
    expect(learnedTime([...old, ...recent])).toBe(18 * 60);
  });
});

describe('planReminders', () => {
  // Wednesday 7 January 2026 at noon, local time.
  const facts: ReminderFacts = {
    now: new Date(2026, 0, 7, 12, 0),
    time: 20 * 60,
    studiedDates: new Set(),
    dueAts: [],
    hasNewWords: true,
  };

  it('covers the next seven days at the chosen time', () => {
    const plan = planReminders(facts);
    expect(plan).toHaveLength(7);
    expect(plan[0]).toEqual({ at: new Date(2026, 0, 7, 20, 0), message: { kind: 'new' } });
    expect(plan[6].at).toEqual(new Date(2026, 0, 13, 20, 0));
  });

  it('skips a studied day and a time already past', () => {
    expect(planReminders({ ...facts, studiedDates: new Set(['2026-01-07']) })[0].at.getDate()).toBe(8);
    expect(planReminders({ ...facts, time: 9 * 60 })[0].at.getDate()).toBe(8);
  });

  it('speaks of the streak only on the day it can still be kept, then of reviews due by then', () => {
    const plan = planReminders({
      ...facts,
      studiedDates: new Set(['2026-01-05', '2026-01-06', '2026-01-07']),
      dueAts: [new Date(2026, 0, 9, 8).toISOString(), new Date(2026, 0, 10, 8).toISOString()],
    });
    expect(plan.map((reminder) => reminder.message)).toEqual([
      { kind: 'streak', days: 3 },
      { kind: 'reviews', count: 1 },
      { kind: 'reviews', count: 2 },
      { kind: 'reviews', count: 2 },
      { kind: 'reviews', count: 2 },
      { kind: 'reviews', count: 2 },
    ]);
  });

  it('says nothing on a day with nothing to say', () => {
    expect(planReminders({ ...facts, hasNewWords: false })).toEqual([]);
  });
});
