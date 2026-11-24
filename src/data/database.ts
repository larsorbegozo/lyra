import { openDatabaseAsync } from 'expo-sqlite';

import { BUNDLED_PACKS } from './bundled-packs';
import { installPacks } from './install-packs';
import { migrate } from './migrate';
import type { SqlDatabase } from './sql-database';

const DATABASE_NAME = 'lyra.db';

export interface AppDatabase {
  db: SqlDatabase;
  /** How long opening, migrating and installing the bundled packs took, to watch on the reference phone. */
  startupMs: number;
}

/** Opens the app database, brings its schema up to date and installs the bundled packs. */
async function openAppDatabase(): Promise<AppDatabase> {
  const started = Date.now();
  const db = await openDatabaseAsync(DATABASE_NAME);
  // Both pragmas are per connection, and foreign_keys cannot change inside a transaction.
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date());
  return { db, startupMs: Date.now() - started };
}

let opening: Promise<AppDatabase> | null = null;

/**
 * The one app database, opened on first call and shared by every caller after that (React may run an effect twice in
 * development, and two connections migrating at once would race). A failed start can be tried again.
 */
export function prepareAppDatabase(): Promise<AppDatabase> {
  opening ??= openAppDatabase().catch((error: unknown) => {
    opening = null;
    throw error;
  });
  return opening;
}
