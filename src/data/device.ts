import { newId } from './new-id';
import type { SqlDatabase } from './sql-database';

const DEVICE_ID_KEY = 'device_id';

/**
 * This install's id, stamped on every review event. Made the first time it is needed and never changed. Two callers
 * racing on a new install both end up with the row that was inserted first.
 */
export async function getDeviceId(db: SqlDatabase, now: Date): Promise<string> {
  const read = () => db.getFirstAsync<{ value: string }>('SELECT value FROM device_meta WHERE key = ?', [DEVICE_ID_KEY]);
  const existing = await read();
  if (existing) return existing.value;
  await db.runAsync('INSERT OR IGNORE INTO device_meta (key, value) VALUES (?, ?)', [DEVICE_ID_KEY, await newId(db, now)]);
  const created = await read();
  if (!created) throw new Error('The device id could not be stored.');
  return created.value;
}
