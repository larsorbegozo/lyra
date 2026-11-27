import { migrate } from './migrate';
import { createTestDatabase } from './test-database';
import type { SqlDatabase } from './sql-database';

async function seededDatabase(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await db.runAsync(
    `INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
     VALUES ('pack-1', 'en', 'es', 1, 'Starter', '[]', '2026-01-01T00:00:00.000Z')`,
    [],
  );
  await db.runAsync(
    `INSERT INTO words (id, pack_id, term, translations) VALUES ('w-cat', 'pack-1', 'cat', '["gato"]')`,
    [],
  );
  return db;
}

function insertEvent(
  db: SqlDatabase,
  id: string,
  overrides: { rating?: string | null; localDate?: string; wordId?: string } = {},
) {
  return db.runAsync(
    `INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
       answered_at, local_date, device_id, target_language, learner_language, pack_version)
     VALUES (?, ?, 'any-game', ?, 1, 0, 900, '2026-01-02T10:00:00.000Z', ?, 'device-a', 'en', 'es', 1)`,
    [
      id,
      overrides.wordId ?? 'w-cat',
      overrides.rating === undefined ? 'good' : overrides.rating,
      overrides.localDate ?? '2026-01-02',
    ],
  );
}

describe('review_events', () => {
  it('accepts a valid event', async () => {
    const db = await seededDatabase();
    await insertEvent(db, 'e1');
    const rows = await db.getAllAsync<{ id: string }>('SELECT id FROM review_events', []);
    expect(rows).toEqual([{ id: 'e1' }]);
  });

  it('can never be updated', async () => {
    const db = await seededDatabase();
    await insertEvent(db, 'e1');
    await expect(db.runAsync("UPDATE review_events SET rating = 'easy' WHERE id = 'e1'", [])).rejects.toThrow(
      /append-only/,
    );
  });

  it('can never be deleted', async () => {
    const db = await seededDatabase();
    await insertEvent(db, 'e1');
    await expect(db.runAsync("DELETE FROM review_events WHERE id = 'e1'", [])).rejects.toThrow(/append-only/);
  });

  it('rejects an unknown rating and a malformed local date', async () => {
    const db = await seededDatabase();
    await expect(insertEvent(db, 'e1', { rating: 'amazing' })).rejects.toThrow();
    await expect(insertEvent(db, 'e2', { localDate: '2026-01-02T10:00:00Z' })).rejects.toThrow();
  });

  it('accepts an event with no rating (a placement answer)', async () => {
    const db = await seededDatabase();
    await insertEvent(db, 'e1', { rating: null });
    expect(await db.getAllAsync('SELECT id, rating FROM review_events', [])).toEqual([{ id: 'e1', rating: null }]);
  });

  it('rejects an event for a word that does not exist', async () => {
    const db = await seededDatabase();
    await expect(insertEvent(db, 'e9', { wordId: 'no-such-word' })).rejects.toThrow();
  });
});

describe('word_packs and cards', () => {
  it('allows one pack per language pair, and other pairs alongside it', async () => {
    const db = await seededDatabase();
    const insert = (id: string, target: string, learner: string) =>
      db.runAsync(
        `INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
         VALUES (?, ?, ?, 1, 't', '[]', '2026-01-01T00:00:00.000Z')`,
        [id, target, learner],
      );
    await expect(insert('pack-2', 'en', 'es')).rejects.toThrow();
    await expect(insert('pack-3', 'en', 'pt')).resolves.toBeDefined();
    await expect(insert('pack-4', 'de', 'es')).resolves.toBeDefined();
  });

  it('keeps one card per word and only known phases', async () => {
    const db = await seededDatabase();
    const insertCard = (phase: string) =>
      db.runAsync(
        `INSERT INTO cards (word_id, phase, due_at, last_review_at, reps, lapses, memory)
         VALUES ('w-cat', ?, '2026-01-02T10:00:00.000Z', NULL, 0, 0, '{}')`,
        [phase],
      );
    await expect(insertCard('mastered')).rejects.toThrow();
    await insertCard('new');
    await expect(insertCard('new')).rejects.toThrow();
  });
});
