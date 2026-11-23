import { openDatabaseAsync } from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';

import { migrate } from './migrate';

const DATABASE_NAME = 'lyra.db';

/** Opens the app database and brings its schema up to date. Call once at startup and share the result. */
export async function openAppDatabase(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(DATABASE_NAME);
  // Both pragmas are per connection, and foreign_keys cannot change inside a transaction.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrate(db);
  return db;
}
