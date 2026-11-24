const pad = (value: number, width: number) => String(value).padStart(width, '0');

/**
 * The calendar date of `date` in the device's time zone, as `YYYY-MM-DD`. "Today", streaks and daily goals use this,
 * never the UTC date (CLAUDE.md): an answer at 23:30 in Buenos Aires belongs to that day, not to the next one in UTC.
 */
export function localDateOf(date: Date): string {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}
