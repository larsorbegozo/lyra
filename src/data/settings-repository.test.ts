import { migrate } from './migrate';
import { loadSessionSize, saveSessionSize } from './settings-repository';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

const now = new Date('2026-02-01T09:00:00.000Z');

async function database(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

describe('session size setting', () => {
  it('is 20 until the learner picks one', async () => {
    expect(await loadSessionSize(await database())).toBe(20);
  });

  it('keeps the latest choice', async () => {
    const db = await database();
    await saveSessionSize(db, 30, now);
    await saveSessionSize(db, 10, now);
    expect(await loadSessionSize(db)).toBe(10);
  });

  it('falls back to the default for a size that is not offered', async () => {
    const db = await database();
    await db.execAsync(
      `INSERT INTO local_settings (key, value, updated_at) VALUES ('session_size', '25', '2026-01-01T00:00:00.000Z')`,
    );
    expect(await loadSessionSize(db)).toBe(20);
  });
});
