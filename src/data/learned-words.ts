import { LEARNED_DATES } from '@/core/keys';
import type { PackHistory } from '@/core/keys';

import type { SqlDatabase } from './sql-database';

// Which words are learned (docs/ARCHITECTURE.md, Word groups and keys): answered right on LEARNED_DATES local dates.
// Only rated answers count, so retries and placement test answers do not.

/** SQL over a word's rated events `e`: the different days it was answered right. */
export const RIGHT_DAYS = 'COUNT(DISTINCT CASE WHEN e.correct = 1 THEN e.local_date END)';

async function loadLearnedWordIds(db: SqlDatabase, packId: string): Promise<Set<string>> {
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

/** When the pack's first rated answer was given, or null before any. */
async function loadFirstAnsweredAt(db: SqlDatabase, packId: string): Promise<string | null> {
  const row = await db.getFirstAsync<{ first: string | null }>(
    `SELECT MIN(e.answered_at) AS first FROM review_events e
       JOIN words w ON w.id = e.word_id
      WHERE w.pack_id = ? AND e.rating IS NOT NULL`,
    [packId],
  );
  return row?.first ?? null;
}

/** What the learner's answers in a pack say for its keys (`keyState`). */
export async function loadPackHistory(db: SqlDatabase, packId: string): Promise<PackHistory> {
  const [learned, firstAnsweredAt] = await Promise.all([
    loadLearnedWordIds(db, packId),
    loadFirstAnsweredAt(db, packId),
  ]);
  return { learned, firstAnsweredAt };
}
