/**
 * Orders strings by their code units: for ids, dates and timestamps, never for words a learner reads. `localeCompare`
 * gives the same order for those, but on Android it is so slow that sorting a history by it held the session results
 * back for over a second.
 */
export function compareText(a: string, b: string): number {
  if (a < b) return -1;
  return a > b ? 1 : 0;
}
