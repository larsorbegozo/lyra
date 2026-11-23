import { MIGRATIONS } from './migrations';
import type { Migration } from './migrations';

/** The slice of the database the migration runner needs. expo-sqlite's `SQLiteDatabase` satisfies it. */
export interface MigrationDatabase {
  execAsync(sql: string): Promise<void>;
  getFirstAsync<T>(sql: string): Promise<T | null>;
  withTransactionAsync(task: () => Promise<void>): Promise<void>;
}

/**
 * Applies every migration newer than the database's `user_version`, each in its own transaction together with the
 * version bump, so a crash can never leave a half-applied schema. Safe to call on every app start.
 * A database newer than this app (a downgrade) is refused rather than guessed at.
 */
export async function migrate(
  db: MigrationDatabase,
  migrations: readonly Migration[] = MIGRATIONS,
): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;
  const latest = migrations.at(-1)?.version ?? 0;
  if (current > latest) {
    throw new Error(`Database is at version ${current}, newer than this app (${latest}). Update the app.`);
  }
  for (const migration of migrations.filter((m) => m.version > current)) {
    await db.withTransactionAsync(async () => {
      await db.execAsync(migration.sql);
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
  }
}
