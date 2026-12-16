import { erasePhoneProgress, forgetAccountSync } from './erase-progress';
import { migrate } from './migrate';
import { claimPhone, hasUnsavedProgress } from './phone-owner';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

const now = new Date('2026-12-16T10:00:00.000Z');

async function emptyDatabase(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

describe('claimPhone', () => {
  it('gives a phone to the first account and refuses any other', async () => {
    const db = await emptyDatabase();
    expect(await claimPhone(db, 'a', now)).toBe(true);
    expect(await claimPhone(db, 'a', now)).toBe(true);
    expect(await claimPhone(db, 'b', now)).toBe(false);
  });

  it.each([
    ['erased', erasePhoneProgress],
    ['kept as a guest after deleting the account', forgetAccountSync],
  ])('is free again once %s', async (_name, release) => {
    const db = await emptyDatabase();
    await claimPhone(db, 'a', now);
    await db.execAsync(`INSERT INTO terms_acceptances (id, user_id, terms_version, accepted_at, uploaded_at)
      VALUES ('t', 'a', '1', '2026-01-02T10:00:00.000Z', '2026-01-02T10:00:00.000Z')`);
    await release(db);
    expect(await claimPhone(db, 'b', now)).toBe(true);
  });

  it.each([
    [
      'downloaded as them',
      `INSERT INTO download_cursors (user_id, stream, received_at, row_id)
       VALUES ('a', 'review_events', '2026-01-02T11:00:00.000Z', 'e1')`,
    ],
    [
      'only ever uploaded as them',
      `INSERT INTO terms_acceptances (id, user_id, terms_version, accepted_at, uploaded_at)
       VALUES ('t', 'a', '1', '2026-01-02T10:00:00.000Z', '2026-01-02T10:00:00.000Z')`,
    ],
  ])('knows the owner of a phone from before owners were recorded, which %s', async (_name, sql) => {
    const db = await emptyDatabase();
    await db.execAsync(sql);
    expect(await claimPhone(db, 'b', now)).toBe(false);
    expect(await claimPhone(db, 'a', now)).toBe(true);
  });
});

describe('hasUnsavedProgress', () => {
  it.each([
    [
      'a placement',
      `INSERT INTO placements (id, pack_id, pack_version, start_chapter_id, source, decided_at, local_date, device_id)
       VALUES ('x', 'p', 1, 'p/c1', 'test', '2026-01-02T10:00:00.000Z', '2026-01-02', 'd')`,
    ],
    [
      'a finished session',
      `INSERT INTO study_sessions (id, started_at, completed_at, local_date, answers, device_id, target_language, learner_language)
       VALUES ('x', '2026-01-02T10:00:00.000Z', '2026-01-02T10:05:00.000Z', '2026-01-02', 1, 'd', 'en', 'es')`,
    ],
    [
      'an opened part',
      `INSERT INTO part_unlocks (id, pack_id, pack_version, part_id, source, unlocked_at, local_date, device_id)
       VALUES ('x', 'p', 1, 'p/a.1', 'starter', '2026-01-02T10:00:00.000Z', '2026-01-02', 'd')`,
    ],
    [
      'accepted terms',
      `INSERT INTO terms_acceptances (id, user_id, terms_version, accepted_at) VALUES ('x', 'a', '1', '2026-01-02T10:00:00.000Z')`,
    ],
    [
      'an answer',
      `INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
         VALUES ('p', 'en', 'es', 1, 'Starter', '[]', '2026-01-01T00:00:00.000Z');
       INSERT INTO words (id, pack_id, term, translations) VALUES ('cat', 'p', 'cat', '["gato"]');
       INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
           answered_at, local_date, device_id, target_language, learner_language, pack_version)
         VALUES ('x', 'cat', 'word-match', 'good', 1, 0, 900, '2026-01-02T10:00:00.000Z', '2026-01-02', 'd', 'en', 'es', 1)`,
    ],
  ])('sees %s that has not been uploaded', async (_name, sql) => {
    const db = await emptyDatabase();
    expect(await hasUnsavedProgress(db, 'a')).toBe(false);
    await db.execAsync(sql);
    expect(await hasUnsavedProgress(db, 'a')).toBe(true);
  });
});
