import type { TFunction } from 'i18next';

import { addDays, localDateOf, startOfLocalDate } from '@/core/time/local-date';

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

/** "Mañana vuelven 9 repasos", or the day itself when it is further off. */
export function returningLine({ date, count }: Returning, language: string, t: TFunction): string {
  const tomorrow = addDays(localDateOf(new Date()), 1);
  if (date === tomorrow) return t('home.returnsTomorrow', { count });
  const day = new Intl.DateTimeFormat(language, { weekday: 'long', day: 'numeric', month: 'long' });
  return t('home.returnsOn', { count, date: day.format(startOfLocalDate(date)) });
}
