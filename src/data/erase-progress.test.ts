import { erasePhoneProgress, forgetAccountSync } from './erase-progress';
import { migrate } from './migrate';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

async function studiedDatabase(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await db.execAsync(`
    INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
      VALUES ('p', 'en', 'es', 1, 'Starter', '[]', '2026-01-01T00:00:00.000Z');
    INSERT INTO words (id, pack_id, term, translations) VALUES ('cat', 'p', 'cat', '["gato"]');
    INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
        answered_at, local_date, device_id, target_language, learner_language, pack_version)
      VALUES ('e1', 'cat', 'word-match', 'good', 1, 0, 900, '2026-01-02T10:00:00.000Z', '2026-01-02', 'device-a', 'en', 'es', 1);
    INSERT INTO cards (word_id, phase, due_at, last_review_at, reps, lapses, memory)
      VALUES ('cat', 'review', '2026-01-05T10:00:00.000Z', '2026-01-02T10:00:00.000Z', 1, 0, '{}');
    INSERT INTO event_uploads (event_id, uploaded_at) VALUES ('e1', '2026-01-02T11:00:00.000Z');
    INSERT INTO download_cursors (user_id, stream, received_at, row_id)
      VALUES ('u1', 'review_events', '2026-01-02T11:00:00.000Z', 'e1');
    INSERT INTO study_sessions (id, started_at, completed_at, local_date, answers, device_id, target_language,
        learner_language, uploaded_at)
      VALUES ('s1', '2026-01-02T10:00:00.000Z', '2026-01-02T10:05:00.000Z', '2026-01-02', 1, 'device-a', 'en', 'es',
        '2026-01-02T11:00:00.000Z');
    INSERT INTO terms_acceptances (id, user_id, terms_version, accepted_at) VALUES
      ('t1', 'u1', '1', '2026-01-02T10:00:00.000Z'), ('t2', 'u2', '1', '2026-01-03T10:00:00.000Z');
    INSERT INTO device_meta (key, value) VALUES ('device_id', 'device-a');
    INSERT INTO local_settings (key, value, updated_at) VALUES
      ('profile_name', 'Lars', '2026-01-02T10:00:00.000Z'), ('profile_avatar', 'photo', '2026-01-02T10:00:00.000Z'), ('profile_photo', 'AAAA', '2026-01-02T10:00:00.000Z'), ('theme', 'dark', '2026-01-02T10:00:00.000Z'),
      ('quests_seen', '{}', '2026-01-02T10:00:00.000Z');
    INSERT INTO placements (id, pack_id, pack_version, start_chapter_id, source, decided_at, local_date, device_id, uploaded_at)
      VALUES ('pl1', 'p', 1, 'p/c1', 'test', '2026-01-02T10:00:00.000Z', '2026-01-02', 'device-a', '2026-01-02T11:00:00.000Z');
    INSERT INTO part_unlocks (id, pack_id, pack_version, part_id, source, unlocked_at, local_date, device_id, uploaded_at)
      VALUES ('u1', 'p', 1, 'p/a.1', 'starter', '2026-01-02T10:00:00.000Z', '2026-01-02', 'device-a', '2026-01-02T11:00:00.000Z');
  `);
  return db;
}

async function count(db: SqlDatabase, table: string): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>(`SELECT COUNT(*) AS n FROM ${table}`, []);
  return row?.n ?? 0;
}

describe('forgetAccountSync', () => {
  it('forgets the sync marks and keeps everything studied', async () => {
    const db = await studiedDatabase();
    await forgetAccountSync(db);
    expect(await count(db, 'event_uploads')).toBe(0);
    expect(await count(db, 'download_cursors')).toBe(0);
    expect(await count(db, 'review_events')).toBe(1);
    expect(await count(db, 'cards')).toBe(1);
    // The placement stays and waits to go up to the next account.
    expect(await db.getAllAsync('SELECT uploaded_at FROM placements', [])).toEqual([{ uploaded_at: null }]);
    expect(await db.getAllAsync('SELECT uploaded_at FROM study_sessions', [])).toEqual([{ uploaded_at: null }]);
    expect(await db.getAllAsync('SELECT uploaded_at FROM part_unlocks', [])).toEqual([{ uploaded_at: null }]);
  });
});

describe('erasePhoneProgress', () => {
  it('erases events, cards and sync marks, and keeps words, packs and the device id', async () => {
    const db = await studiedDatabase();
    await erasePhoneProgress(db);
    for (const table of ['review_events', 'cards', 'event_uploads', 'download_cursors', 'placements', 'study_sessions', 'part_unlocks']) {
      expect(await count(db, table)).toBe(0);
    }
    expect(await count(db, 'words')).toBe(1);
    expect(await count(db, 'word_packs')).toBe(1);
    expect(await count(db, 'device_meta')).toBe(1);
  });

  it('erases the accepted terms, except those of the account about to use the phone', async () => {
    const db = await studiedDatabase();
    await erasePhoneProgress(db, 'u2');
    expect(await db.getAllAsync('SELECT user_id FROM terms_acceptances', [])).toEqual([{ user_id: 'u2' }]);
    await erasePhoneProgress(db);
    expect(await count(db, 'terms_acceptances')).toBe(0);
  });

  it('erases the name, avatar and photo, and keeps the other choices for this phone', async () => {
    const db = await studiedDatabase();
    await erasePhoneProgress(db);
    const keys = await db.getAllAsync<{ key: string }>("SELECT key FROM local_settings WHERE key IN ('profile_name', 'profile_avatar', 'profile_photo', 'theme')", []);
    expect(keys.map((row) => row.key)).toEqual(['theme']);
  });

  it('leaves the append-only protection in place afterwards', async () => {
    const db = await studiedDatabase();
    await erasePhoneProgress(db);
    await db.execAsync(`
      INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
          answered_at, local_date, device_id, target_language, learner_language, pack_version)
        VALUES ('e2', 'cat', 'word-match', 'good', 1, 0, 900, '2026-01-03T10:00:00.000Z', '2026-01-03', 'device-a', 'en', 'es', 1);
    `);
    await expect(db.runAsync("DELETE FROM review_events WHERE id = 'e2'", [])).rejects.toThrow(/append-only/);
    await expect(db.runAsync("UPDATE review_events SET rating = 'easy' WHERE id = 'e2'", [])).rejects.toThrow(
      /append-only/,
    );
    await db.execAsync(`
      INSERT INTO study_sessions (id, started_at, completed_at, local_date, answers, device_id, target_language,
          learner_language)
        VALUES ('s2', '2026-01-03T10:00:00.000Z', '2026-01-03T10:05:00.000Z', '2026-01-03', 1, 'device-a', 'en', 'es');
    `);
    await expect(db.runAsync("DELETE FROM study_sessions WHERE id = 's2'", [])).rejects.toThrow(/append-only/);
    await db.execAsync(`
      INSERT INTO part_unlocks (id, pack_id, pack_version, part_id, source, unlocked_at, local_date, device_id)
        VALUES ('u2', 'p', 1, 'p/a.1', 'key', '2026-01-03T10:00:00.000Z', '2026-01-03', 'device-a');
    `);
    await expect(db.runAsync("DELETE FROM part_unlocks WHERE id = 'u2'", [])).rejects.toThrow(/append-only/);
    await expect(db.runAsync("UPDATE part_unlocks SET source = 'starter' WHERE id = 'u2'", [])).rejects.toThrow(
      /append-only/,
    );
    await expect(db.runAsync("UPDATE study_sessions SET local_date = '2026-01-01' WHERE id = 's2'", [])).rejects.toThrow(
      /append-only/,
    );
  });
});
