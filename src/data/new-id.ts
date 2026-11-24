import { uuidv7, UUIDV7_RANDOM_BYTES } from '@/core/ids/uuidv7';

import type { SqlDatabase } from './sql-database';

/**
 * A new UUIDv7 for a row made on this device. The random part comes from SQLite's `randomblob()`, which reads the
 * operating system's secure random source, so ids from different devices do not collide when they sync.
 */
export async function newId(db: SqlDatabase, now: Date): Promise<string> {
  const row = await db.getFirstAsync<{ bytes: string }>(`SELECT hex(randomblob(${UUIDV7_RANDOM_BYTES})) AS bytes`, []);
  if (!row) throw new Error('SQLite returned no random bytes.');
  const random = Uint8Array.from(row.bytes.match(/../g) ?? [], (pair) => parseInt(pair, 16));
  return uuidv7(now.getTime(), random);
}
