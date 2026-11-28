import { LEARNED_DATES } from '@/core/keys';

import type { SqlDatabase } from './sql-database';

// Which words are learned (docs/ARCHITECTURE.md, Word groups and keys): answered right on LEARNED_DATES local dates.
// Only rated answers count, so retries and placement test answers do not.

/** SQL over a word's rated events `e`: the different days it was answered right. */
export const RIGHT_DAYS = 'COUNT(DISTINCT CASE WHEN e.correct = 1 THEN e.local_date END)';

export async function loadLearnedWordIds(db: SqlDatabase, packId: string): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ word_id: string }>(
    `SELECT e.word_id FROM review_events e
       JOIN words w ON w.id = e.word_id
      WHERE w.pack_id = ? AND e.rating IS NOT NULL
      GROUP BY e.word_id
     HAVING ${RIGHT_DAYS} >= ?`,
    [packId, LEARNED_DATES],
  );
  return new Set(rows.map((row) => row.word_id));
}
