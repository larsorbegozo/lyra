import type { CardState, ReviewEvent, WordState } from '../learning';
import { isRated, wordState } from '../learning';
import { PLACEMENT_EXERCISE } from '../placement';
import { addDays, weekdayOf } from '../time/local-date';
import { compareText } from '../text/compare';

// Everything on the stats screen (design/DESIGN.md §14, Profile), derived from review events and cards. Nothing here is
// stored: events are the source of truth (CLAUDE.md), so every number can be rebuilt on any device. Pure TypeScript.

export interface Share {
  correct: number;
  total: number;
  /** correct / total, or null when there is nothing to divide. */
  rate: number | null;
}

const share = (correct: number, total: number): Share => ({
  correct,
  total,
  rate: total === 0 ? null : correct / total,
});

/**
 * The answers that are study: the rated ones, and the earlier rounds of a new word, which are stored unrated and count
 * when the word's first rated answer came the same day. A placement answer, or practice of a word taught before, has no
 * rating and is not study.
 */
export function studyEvents(events: readonly ReviewEvent[]): ReviewEvent[] {
  const taughtOn = new Map<string, string>();
  for (const event of events) {
    if (isRated(event) && (taughtOn.get(event.wordId) ?? event.localDate) >= event.localDate) taughtOn.set(event.wordId, event.localDate);
  }
  return events.filter(
    (event) =>
      isRated(event) || (event.exerciseType !== PLACEMENT_EXERCISE && taughtOn.get(event.wordId) === event.localDate),
  );
}

/**
 * How many answers were right. Only the first attempt at a word in a session (and round) is ever stored, so this is
 * first tries. Study answers only: a placement answer is asked at the edge of what the learner knows on purpose, so it
 * would drag this down without saying anything about their memory.
 */
export function accuracy(events: readonly ReviewEvent[]): Share {
  const counted = studyEvents(events);
  return share(counted.filter((event) => event.correct).length, counted.length);
}

/**
 * How often a word already seen was remembered: the answers to a word that had at least one earlier answer, so a first
 * meeting (which cannot be remembered) is left out. `events` are in any order; they are ordered by time here.
 */
export function retention(events: readonly ReviewEvent[]): Share {
  const seen = new Set<string>();
  let correct = 0;
  let total = 0;
  for (const event of events.filter(isRated).sort(
    (a, b) => compareText(a.answeredAt, b.answeredAt) || compareText(a.id, b.id),
  )) {
    if (seen.has(event.wordId)) {
      total += 1;
      if (event.correct) correct += 1;
    }
    seen.add(event.wordId);
  }
  return share(correct, total);
}

/** Answers given on each local calendar date (`YYYY-MM-DD`), placement answers included. Dates with none are absent. */
export function activityByDate(events: readonly ReviewEvent[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const event of events) counts.set(event.localDate, (counts.get(event.localDate) ?? 0) + 1);
  return counts;
}

/** The daily goals a learner can pick, in study answers (design/DESIGN.md §14, "Racha y meta diaria"). */
export const DAILY_GOALS = [10, 20, 30, 50] as const;
export type DailyGoal = (typeof DAILY_GOALS)[number];
export const DEFAULT_DAILY_GOAL: DailyGoal = 20;

/** Study answers given on `date`: what the daily goal counts (see `studyEvents`). */
export const studyAnswersOn = (events: readonly ReviewEvent[], date: string): number =>
  studyEvents(events).filter((event) => event.localDate === date).length;

export interface Streaks {
  /** Days in a row up to today. A streak that reached yesterday is still alive today, until today ends without an answer. */
  current: number;
  best: number;
}

/** Runs of consecutive active days: for the streak, days with a finished session. `today` is the learner's local date. */
export function streaks(activeDates: ReadonlySet<string>, today: string): Streaks {
  let best = 0;
  for (const date of activeDates) {
    if (activeDates.has(addDays(date, -1))) continue; // not the start of a run
    let length = 1;
    while (activeDates.has(addDays(date, length))) length += 1;
    best = Math.max(best, length);
  }
  let current = 0;
  let day = activeDates.has(today) ? today : addDays(today, -1);
  while (activeDates.has(day)) {
    current += 1;
    day = addDays(day, -1);
  }
  return { current, best };
}

/** How many words are in each state. A word with no card is new. */
export function countByState(
  wordIds: readonly string[],
  cards: ReadonlyMap<string, CardState>,
): Record<WordState, number> {
  const counts: Record<WordState, number> = { new: 0, learning: 0, familiar: 0, mastered: 0 };
  for (const wordId of wordIds) counts[wordState(cards.get(wordId) ?? null)] += 1;
  return counts;
}

/** Streak lengths worth a line of their own on the results (design/DESIGN.md §14). */
export const STREAK_MILESTONES = [7, 30, 100, 365] as const;
export type StreakMilestone = (typeof STREAK_MILESTONES)[number];

/** The streak lengths from which the flame on the streak screen grows: a flame, sparks, a halo, a second flame. */
export const FLAME_FROM = [1, 7, 30, 100] as const;
export type FlameLevel = 1 | 2 | 3 | 4;

/** Which flame a streak of `days` gets (design/DESIGN.md §14, Session results). */
export const flameLevel = (days: number): FlameLevel => Math.max(1, FLAME_FROM.filter((from) => days >= from).length) as FlameLevel;

/** What a finished session did to the streak. */
export type StreakMoment =
  /** The first day the learner ever counted. */
  | { kind: 'first'; days: 1 }
  /** Day 1 after a lost streak; `best` is the longest run so far. */
  | { kind: 'again'; days: 1; best: number }
  /** This session is the one that reached a milestone. */
  | { kind: 'milestone'; days: StreakMilestone }
  /** Any other day, a day already counted included. */
  | { kind: 'ongoing'; days: number };

/** `datesBefore` are the days counted without the session just finished, which counts `date`. */
export function streakMoment(datesBefore: ReadonlySet<string>, date: string): StreakMoment {
  const { current } = streaks(new Set([...datesBefore, date]), date);
  if (datesBefore.has(date)) return { kind: 'ongoing', days: current };
  if (datesBefore.size === 0) return { kind: 'first', days: 1 };
  if (current === 1) return { kind: 'again', days: 1, best: streaks(datesBefore, date).best };
  const milestone = STREAK_MILESTONES.find((days) => days === current);
  return milestone === undefined ? { kind: 'ongoing', days: current } : { kind: 'milestone', days: milestone };
}

export interface WeekDay {
  date: string;
  /** `pending` is today before it counts; `missed` a past day that did not. */
  status: 'counted' | 'missed' | 'pending' | 'future';
}

/** The Monday-to-Sunday week of `today`, with which days the streak counts. */
export function weekOf(dates: ReadonlySet<string>, today: string): WeekDay[] {
  const monday = addDays(today, -weekdayOf(today));
  return Array.from({ length: 7 }, (_, weekday) => {
    const date = addDays(monday, weekday);
    if (dates.has(date)) return { date, status: 'counted' };
    return { date, status: date === today ? 'pending' : date < today ? 'missed' : 'future' };
  });
}

export interface DayActivity {
  date: string;
  count: number;
}

/** The answers on each day of the Monday-to-Sunday week of `today`. Days still to come have none. */
export function weekActivity(activity: ReadonlyMap<string, number>, today: string): DayActivity[] {
  const monday = addDays(today, -weekdayOf(today));
  return Array.from({ length: 7 }, (_, weekday) => {
    const date = addDays(monday, weekday);
    return { date, count: activity.get(date) ?? 0 };
  });
}
