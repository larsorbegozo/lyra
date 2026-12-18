import type { SqlDatabase } from './sql-database';

const OWNER_KEY = 'sync_owner';

/** Run inside the same transaction as whatever makes the phone nobody's again. */
export const FORGET_OWNER_SQL = `DELETE FROM local_settings WHERE key = '${OWNER_KEY}';`;

/**
 * Whether this phone's progress may sync with this account. What is stored here belongs to one account at a time: a phone
 * with no owner becomes this account's (guest progress goes with it), and another account's phone says no. A phone from
 * before owners were recorded belongs to whoever it has downloaded from or sent accepted terms as.
 */
export async function claimPhone(db: SqlDatabase, userId: string, now: Date): Promise<boolean> {
  const owners = await db.getAllAsync<{ id: string }>(
    `SELECT value AS id FROM local_settings WHERE key = ?
     UNION SELECT user_id FROM (
       SELECT user_id FROM download_cursors
       UNION SELECT user_id FROM terms_acceptances WHERE uploaded_at IS NOT NULL
     ) WHERE NOT EXISTS (SELECT 1 FROM local_settings WHERE key = ?)`,
    [OWNER_KEY, OWNER_KEY],
  );
  if (owners.some((owner) => owner.id !== userId)) return false;
  await db.runAsync(
    'INSERT INTO local_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT (key) DO NOTHING',
    [OWNER_KEY, userId, now.toISOString()],
  );
  return true;
}

/** Whether anything this account did on this phone is still waiting to reach the server. */
export async function hasUnsavedProgress(db: SqlDatabase, userId: string): Promise<boolean> {
  const row = await db.getFirstAsync<{ unsaved: number }>(
    `SELECT EXISTS (SELECT 1 FROM review_events e WHERE NOT EXISTS (SELECT 1 FROM event_uploads u WHERE u.event_id = e.id))
       OR EXISTS (SELECT 1 FROM placements WHERE uploaded_at IS NULL)
       OR EXISTS (SELECT 1 FROM study_sessions WHERE uploaded_at IS NULL)
       OR EXISTS (SELECT 1 FROM part_unlocks WHERE uploaded_at IS NULL)
       OR EXISTS (SELECT 1 FROM decks WHERE dirty = 1)
       OR EXISTS (SELECT 1 FROM deck_cards WHERE dirty = 1)
       OR EXISTS (SELECT 1 FROM deck_images WHERE uploaded_at IS NULL AND id IN (SELECT image_id FROM deck_cards WHERE deleted_at IS NULL))
       OR EXISTS (SELECT 1 FROM deck_review_events WHERE uploaded_at IS NULL)
       OR EXISTS (SELECT 1 FROM terms_acceptances WHERE uploaded_at IS NULL AND user_id = ?) AS unsaved`,
    [userId],
  );
  return row?.unsaved === 1;
}
