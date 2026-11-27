import { streaks } from '../stats';
import { addDays, localDateOf } from '../time/local-date';

// The daily reminder's plan (docs/ARCHITECTURE.md, Daily reminder): when it sounds and what each day says. Pure: the
// phone's scheduling lives in src/features/reminders. A time of day is minutes after local midnight.

/** The time before there is enough to learn one from. */
export const DEFAULT_REMINDER_TIME = 20 * 60;
/** The steps and limits of a time of day, learned or chosen. */
export const REMINDER_STEP = 15;
export const EARLIEST_CHOSEN_TIME = 6 * 60;
export const LATEST_CHOSEN_TIME = 23 * 60;
const EARLIEST_LEARNED_TIME = 8 * 60;
const LATEST_LEARNED_TIME = 22 * 60;
/** Days with a session looked at, and the fewest that say anything. */
const LEARNING_DAYS = 14;
const MIN_LEARNING_DAYS = 3;
/** A study day is counted from 04:00, so a session after midnight sorts late rather than early. */
const DAY_STARTS_AT = 4 * 60;
const DAYS_AHEAD = 7;

/** When a session was finished, on the phone's clock. */
export interface SessionEnd {
  localDate: string;
  minutes: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/**
 * The time the learner usually studies: the median of the first session of each of the latest days with one. Null before
 * there are enough days to say.
 */
export function learnedTime(ends: readonly SessionEnd[]): number | null {
  const firstOfDay = new Map<string, number>();
  for (const { localDate, minutes } of ends) {
    const late = minutes < DAY_STARTS_AT ? minutes + 24 * 60 : minutes;
    firstOfDay.set(localDate, Math.min(late, firstOfDay.get(localDate) ?? late));
  }
  const days = [...firstOfDay.keys()].sort().slice(-LEARNING_DAYS);
  if (days.length < MIN_LEARNING_DAYS) return null;
  const times = days.map((day) => firstOfDay.get(day)!).sort((a, b) => a - b);
  const middle = (times.length - 1) / 2;
  const median = (times[Math.floor(middle)] + times[Math.ceil(middle)]) / 2;
  const rounded = Math.round(median / REMINDER_STEP) * REMINDER_STEP;
  return clamp(rounded, EARLIEST_LEARNED_TIME, LATEST_LEARNED_TIME);
}

export type ReminderMessage = { kind: 'streak'; days: number } | { kind: 'reviews'; count: number } | { kind: 'new' };

export interface Reminder {
  at: Date;
  message: ReminderMessage;
}

export interface ReminderFacts {
  now: Date;
  time: number;
  /** Local dates with a finished session. */
  studiedDates: ReadonlySet<string>;
  /** When each studied word is due, UTC ISO 8601. */
  dueAts: readonly string[];
  /** There are words never studied. */
  hasNewWords: boolean;
}

const atTime = (localDate: string, minutes: number): Date => {
  const [year, month, day] = localDate.split('-').map(Number);
  return new Date(year, month - 1, day, Math.floor(minutes / 60), minutes % 60);
};

function messageFor(date: string, at: Date, facts: ReminderFacts): ReminderMessage | null {
  // The day is not studied yet, so a run reaching the day before can still be kept on it.
  const { current } = streaks(facts.studiedDates, date);
  if (current > 0) return { kind: 'streak', days: current };
  const count = facts.dueAts.filter((dueAt) => Date.parse(dueAt) <= at.getTime()).length;
  if (count > 0) return { kind: 'reviews', count };
  return facts.hasNewWords ? { kind: 'new' } : null;
}

/** The reminders of the coming week: none for a studied day, a time already past or a day with nothing to say. */
export function planReminders(facts: ReminderFacts): Reminder[] {
  const today = localDateOf(facts.now);
  return Array.from({ length: DAYS_AHEAD }, (_, ahead) => addDays(today, ahead)).flatMap((date) => {
    const at = atTime(date, facts.time);
    if (at <= facts.now || facts.studiedDates.has(date)) return [];
    const message = messageFor(date, at, facts);
    return message === null ? [] : [{ at, message }];
  });
}
