import { DEFAULT_SESSION_SIZE, SESSION_SIZES } from '@/core/session';
import type { SessionSize } from '@/core/session';

import type { SqlDatabase } from './sql-database';

// What the learner chose on this phone (`local_settings`). Local only: nothing here is synced or sent anywhere. A
// choice never made, or a stored value that makes no sense, reads as the default: a preference must never stop a
// study session.

const SESSION_SIZE_KEY = 'session_size';

/** Items in an Aprender session. */
export async function loadSessionSize(db: SqlDatabase): Promise<SessionSize> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM local_settings WHERE key = ?', [
    SESSION_SIZE_KEY,
  ]);
  return SESSION_SIZES.find((size) => String(size) === row?.value) ?? DEFAULT_SESSION_SIZE;
}

export async function saveSessionSize(db: SqlDatabase, size: SessionSize, now: Date): Promise<void> {
  await db.runAsync(
    `INSERT INTO local_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [SESSION_SIZE_KEY, String(size), now.toISOString()],
  );
}
