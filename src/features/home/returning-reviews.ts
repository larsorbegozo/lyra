import { localDateOf } from '@/core/time/local-date';

export interface Returning {
  /** The first local date after today on which something comes back. */
  date: string;
  count: number;
}

/** The next day reviews come back, from when each studied word is due; null when none is waiting on a later day. */
export function returningReviews(dueAts: readonly string[], now: Date): Returning | null {
  const today = localDateOf(now);
  const later = dueAts.map((dueAt) => localDateOf(new Date(dueAt))).filter((date) => date > today);
  const [date] = [...later].sort();
  return date === undefined ? null : { date, count: later.filter((other) => other === date).length };
}
