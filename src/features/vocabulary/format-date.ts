/** A calendar date `YYYY-MM-DD` (the learner's local date, as stored on review events) as that day at local midnight. */
export function parseLocalDate(localDate: string): Date {
  const [year, month, day] = localDate.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/** A short day for the learner's language, for example "12 dic" in Spanish. */
export function formatDay(language: string, date: Date): string {
  return new Intl.DateTimeFormat(language, { day: 'numeric', month: 'short' }).format(date);
}
