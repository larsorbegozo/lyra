/** A calendar date `YYYY-MM-DD` (the learner's local date, as stored on review events) as that day at local midnight. */
export function parseLocalDate(localDate: string): Date {
  const [year, month, day] = localDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** The name of a day's weekday, or only its initial. */
export function formatWeekday(language: string, date: Date, width: 'narrow' | 'long'): string {
  return new Intl.DateTimeFormat(language, { weekday: width }).format(date);
}

/** A time of day, given as minutes after midnight, as the language writes it (12 or 24 hours). */
export function formatTime(language: string, minutes: number): string {
  const date = new Date(2026, 0, 1, Math.floor(minutes / 60), minutes % 60);
  return new Intl.DateTimeFormat(language, { hour: 'numeric', minute: '2-digit' }).format(date);
}

/** A short day for the learner's language, for example "12 dic" in Spanish. */
export function formatDay(language: string, date: Date): string {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short' }).format(date);
}
