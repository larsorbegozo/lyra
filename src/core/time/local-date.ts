const pad = (value: number, width: number) => String(value).padStart(width, '0');

/**
 * The calendar date of `date` in the device's time zone, as `YYYY-MM-DD`. "Today", streaks and daily goals use this,
 * never the UTC date (CLAUDE.md): an answer at 23:30 in Buenos Aires belongs to that day, not to the next one in UTC.
 */
export function localDateOf(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** The first moment of a local date in the device's time zone. */
export function startOfLocalDate(localDate: string): Date {
  const [year, month, day] = localDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** The calendar date `days` after `localDate` (before, when negative), both `YYYY-MM-DD`. Counts calendar days, so a clock change never skips or repeats one. */
export function addDays(localDate: string, days: number): string {
  const [year, month, day] = localDate.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/** The weekday of a calendar date, 0 for Monday to 6 for Sunday. */
export function weekdayOf(localDate: string): number {
  const [year, month, day] = localDate.split('-').map(Number);
  return (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
}
