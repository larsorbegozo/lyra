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

describe('migrate from a database installed before chapters', () => {
  it('keeps every word and the order it was installed in, with no chapter until its pack is installed again', async () => {
    const db = createTestDatabase();
    await migrate(db, MIGRATIONS.slice(0, 4));
    await db.runAsync(
      `INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
       VALUES ('en:es', 'en', 'es', 3, 'Starter', '[]', '2026-01-01T00:00:00.000Z')`,
      [],
    );
    for (const id of ['b', 'a', 'c']) {
      await db.runAsync(`INSERT INTO words (id, pack_id, term, translations) VALUES (?, 'en:es', ?, '["x"]')`, [id, id]);
    }

    await migrate(db);

    expect(await db.getAllAsync('SELECT id, chapter_id, position FROM words ORDER BY position', [])).toEqual([
      { id: 'b', chapter_id: null, position: 1 },
      { id: 'a', chapter_id: null, position: 2 },
      { id: 'c', chapter_id: null, position: 3 },
    ]);
  });
});

describe('migrate from a database installed before onboarding', () => {
  const onboardingFlags = (db: SqlDatabase) =>
    db.getAllAsync(`SELECT key FROM local_settings WHERE key = 'onboarding_completed_at'`, []);

  it('counts a phone that already has answers as done, so it is never sent through onboarding', async () => {
    const db = createTestDatabase();
    await migrate(db, MIGRATIONS.slice(0, 9));
    await db.execAsync(`
      INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
      VALUES ('en:es', 'en', 'es', 1, 'Starter', '[]', '2026-01-01T00:00:00.000Z');
      INSERT INTO words (id, pack_id, term, translations) VALUES ('a', 'en:es', 'a', '["x"]');
      INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms, answered_at,
        local_date, device_id, target_language, learner_language, pack_version)
      VALUES ('e1', 'a', 'word-match', 'good', 1, 0, 1000, '2026-01-02T00:00:00.000Z', '2026-01-02', 'd', 'en', 'es', 1);
    `);

    await migrate(db);

    expect(await onboardingFlags(db)).toHaveLength(1);
  });

  it('leaves a phone with no answers to go through it', async () => {
    const db = createTestDatabase();
    await migrate(db);
    expect(await onboardingFlags(db)).toHaveLength(0);
  });
});

describe('migrate to review events that may have no rating', () => {
  async function phoneWithAnUploadedEvent(): Promise<SqlDatabase> {
    const db = createTestDatabase();
    await migrate(db, MIGRATIONS.slice(0, 11));
    await db.execAsync(`
      INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
      VALUES ('en:es', 'en', 'es', 1, 'Starter', '[]', '2026-01-01T00:00:00.000Z');
      INSERT INTO words (id, pack_id, term, translations) VALUES ('a', 'en:es', 'a', '["x"]');
      INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms, answered_at,
        local_date, device_id, target_language, learner_language, pack_version)
      VALUES ('e1', 'a', 'word-match', 'good', 1, 0, 900, '2026-01-02T10:00:00.000Z', '2026-01-02', 'd', 'en', 'es', 1);
      INSERT INTO event_uploads (event_id, uploaded_at) VALUES ('e1', '2026-01-02T11:00:00.000Z');
    `);
    await migrate(db);
    return db;
  }

  it('keeps every event and its upload mark unchanged', async () => {
    const db = await phoneWithAnUploadedEvent();
    expect(await db.getAllAsync('SELECT id, word_id, rating, correct, local_date FROM review_events', [])).toEqual([
      { id: 'e1', word_id: 'a', rating: 'good', correct: 1, local_date: '2026-01-02' },
    ]);
    expect(await db.getAllAsync('SELECT event_id FROM event_uploads', [])).toEqual([{ event_id: 'e1' }]);
  });

  it('still refuses to update or delete an event, and still links uploads and words to real rows', async () => {
    const db = await phoneWithAnUploadedEvent();
    await expect(db.runAsync("UPDATE review_events SET rating = NULL WHERE id = 'e1'", [])).rejects.toThrow(/append-only/);
    await expect(db.runAsync("DELETE FROM review_events WHERE id = 'e1'", [])).rejects.toThrow(/append-only/);
    await expect(
      db.runAsync("INSERT INTO event_uploads (event_id, uploaded_at) VALUES ('missing', '2026-01-03T00:00:00Z')", []),
    ).rejects.toThrow();
    await expect(
      db.runAsync(
        `INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
           answered_at, local_date, device_id, target_language, learner_language, pack_version)
         VALUES ('e2', 'nope', 'x', NULL, 0, 0, 1, '2026-01-03T00:00:00.000Z', '2026-01-03', 'd', 'en', 'es', 1)`,
        [],
      ),
    ).rejects.toThrow();
  });

  it('keeps the indexes', async () => {
    const db = await phoneWithAnUploadedEvent();
    const rows = await db.getAllAsync<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'review_events' AND name NOT LIKE 'sqlite_%' ORDER BY name",
      [],
    );
    expect(rows.map((row) => row.name)).toEqual(['review_events_local_date', 'review_events_word_answered']);
  });
});

describe('migrate', () => {
  it('builds the schema on a new database and records the version', async () => {
    const db = createTestDatabase();
    await migrate(db);
    expect(await version(db)).toBe(LATEST);
    expect(await tables(db)).toEqual(['cards', 'chapters', 'deck_cards',
      'deck_images',
      'deck_review_events', 'decks', 'device_meta', 'download_cursors', 'event_uploads', 'local_settings', 'part_unlocks', 'placements', 'review_events', 'study_sessions', 'terms_acceptances', 'word_groups', 'word_packs', 'word_parts', 'words']);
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

describe('migrate from a database with a download cursor from before study sessions', () => {
  it('keeps how far the events were read', async () => {
    const db = createTestDatabase();
    await migrate(db, MIGRATIONS.slice(0, 13));
    await db.execAsync(
      `INSERT INTO download_cursors (user_id, received_at, event_id) VALUES ('u1', '2026-01-02T11:00:00.000Z', 'e1')`,
    );

    await migrate(db);

    expect(await db.getAllAsync('SELECT * FROM download_cursors', [])).toEqual([
      { user_id: 'u1', stream: 'review_events', received_at: '2026-01-02T11:00:00.000Z', row_id: 'e1' },
    ]);
  });
});
