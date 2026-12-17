import type { SqlDatabase } from './sql-database';

// Until when the signed-in account has Premium, as last read from the server. Kept on the phone so that what is locked
// stays right offline (docs/ARCHITECTURE.md, Mis mazos). Erased with the rest of the account's data (erase-progress.ts).
// The server is what enforces Premium; this only decides what the interface shows.

const KEY = 'premium_until';

/** The part of the Supabase client that reading Premium uses. The real client fits; tests pass a fake. */
export interface PremiumClient {
  from(table: 'premium'): {
    select(columns: string): {
      maybeSingle(): PromiseLike<{ data: unknown; error: { message: string } | null }>;
    };
  };
}

/** The account's Premium date on the server, or null when it never had Premium. */
export async function fetchPremiumUntil(client: PremiumClient): Promise<Date | null> {
  const { data, error } = await client.from('premium').select('premium_until').maybeSingle();
  if (error) throw new Error(`Premium could not be read from the server: ${error.message}`);
  if (data === null) return null;
  const value = typeof data === 'object' && 'premium_until' in data ? data.premium_until : undefined;
  const until = new Date(typeof value === 'string' ? value : NaN);
  if (Number.isNaN(until.getTime())) throw new Error('The server sent a Premium date that is not a date.');
  return until;
}

export async function savePremiumUntil(db: SqlDatabase, until: Date | null, now: Date): Promise<void> {
  if (until === null) {
    await db.runAsync('DELETE FROM local_settings WHERE key = ?', [KEY]);
    return;
  }
  await db.runAsync(
    `INSERT INTO local_settings (key, value, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [KEY, until.toISOString(), now.toISOString()],
  );
}

/** Whether the last Premium date read from the server is still ahead. */
export async function hasPremium(db: SqlDatabase, now: Date): Promise<boolean> {
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM local_settings WHERE key = ?', [KEY]);
  return row !== null && row !== undefined && Date.parse(row.value) > now.getTime();
}
