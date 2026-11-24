import { migrate } from './migrate';
import { MIGRATIONS } from './migrations';
import { createTestDatabase } from './test-database';
import type { SqlDatabase } from './sql-database';

const LATEST = MIGRATIONS[MIGRATIONS.length - 1].version;

async function version(db: SqlDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version', []);
  return row?.user_version ?? -1;
}

async function tables(db: SqlDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    [],
  );
  return rows.map((r) => r.name);
}

describe('migrations list', () => {
  it('numbers migrations 1, 2, 3 ... with no gaps or repeats', () => {
    expect(MIGRATIONS.map((m) => m.version)).toEqual(MIGRATIONS.map((_, i) => i + 1));
  });
});

describe('migrate', () => {
  it('builds the schema on a new database and records the version', async () => {
    const db = createTestDatabase();
    await migrate(db);
    expect(await version(db)).toBe(LATEST);
    expect(await tables(db)).toEqual(['cards', 'device_meta', 'review_events', 'word_packs', 'words']);
  });

  it('is safe to run again on every app start', async () => {
    const db = createTestDatabase();
    await migrate(db);
    await migrate(db);
    expect(await version(db)).toBe(LATEST);
  });

  it('applies only the migrations newer than the database', async () => {
    const db = createTestDatabase();
    const extra = { version: LATEST + 1, sql: 'CREATE TABLE later (id TEXT PRIMARY KEY NOT NULL);' };
    await migrate(db);
    await migrate(db, [...MIGRATIONS, extra]);
    expect(await version(db)).toBe(LATEST + 1);
    expect(await tables(db)).toContain('later');
  });

  it('rolls a failed migration back completely and keeps the old version', async () => {
    const db = createTestDatabase();
    await migrate(db);
    const broken = {
      version: LATEST + 1,
      sql: 'CREATE TABLE half_done (id TEXT); THIS IS NOT SQL;',
    };
    await expect(migrate(db, [...MIGRATIONS, broken])).rejects.toThrow();
    expect(await version(db)).toBe(LATEST);
    expect(await tables(db)).not.toContain('half_done');
  });

  it('refuses a database newer than the app instead of guessing', async () => {
    const db = createTestDatabase();
    await migrate(db);
    await expect(migrate(db, [])).rejects.toThrow(/newer than this app/);
  });
});
