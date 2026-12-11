import { LEARNED_DATES } from '@/core/keys';
import type { PackHistory } from '@/core/keys';
import { localDateOf } from '@/core/time/local-date';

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

/** The words answered right on one day only, that day being `today`: they count once they are right on another day. */
async function loadWaitingWordIds(db: SqlDatabase, packId: string, today: string): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ word_id: string }>(
    `SELECT e.word_id FROM review_events e
       JOIN words w ON w.id = e.word_id
      WHERE w.pack_id = ? AND e.rating IS NOT NULL
      GROUP BY e.word_id
     HAVING ${RIGHT_DAYS} = 1 AND MAX(CASE WHEN e.correct = 1 THEN e.local_date END) = ?`,
    [packId, today],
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
export async function loadPackHistory(db: SqlDatabase, packId: string, now: Date = new Date()): Promise<PackHistory> {
  const [learned, waiting, firstAnsweredAt] = await Promise.all([
    loadLearnedWordIds(db, packId),
    loadWaitingWordIds(db, packId, localDateOf(now)),
    loadFirstAnsweredAt(db, packId),
  ]);
  return { learned, waiting, firstAnsweredAt };
}

/**
 * The words with at least one rated answer, those the path has taught, each with the time of its first one. Placement
 * test answers are unrated, so they are not.
 */
export async function loadIntroducedAt(db: SqlDatabase, packId: string): Promise<Map<string, string>> {
  const rows = await db.getAllAsync<{ word_id: string; first: string }>(
    `SELECT e.word_id, MIN(e.answered_at) AS first FROM review_events e
       JOIN words w ON w.id = e.word_id
      WHERE w.pack_id = ? AND e.rating IS NOT NULL
      GROUP BY e.word_id`,
    [packId],
  );
  return new Map(rows.map((row) => [row.word_id, row.first]));
}
