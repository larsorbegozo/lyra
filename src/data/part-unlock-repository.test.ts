import type { PartUnlock, UnlockSource } from '@/core/keys';
import { parsePack } from '@/core/packs';

import { importPack } from './import-pack';
import { migrate } from './migrate';
import { listUnuploadedPartUnlocks, loadKeyState, openPart } from './part-unlock-repository';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

const PACK = 'en:es';
const wordIds = (prefix: string) => Array.from({ length: 5 }, (_, i) => `${prefix}-${i}`);
const parts = { 'a.1': wordIds('a1'), 'a.2': wordIds('a2'), 'b.1': wordIds('b1') };
const all = Object.values(parts).flat();

const pack = parsePack({
  formatVersion: 3,
  targetLanguage: 'en',
  learnerLanguage: 'es',
  version: 1,
  title: 'Starter',
  sources: [
    { kind: 'word-list', description: 'x', license: 'CC0-1.0' },
    { kind: 'translation', description: 'x', license: 'CC0-1.0' },
  ],
  words: all.map((id) => ({ id, term: id, translations: [id] })),
  chapters: [{ id: 'all', title: 'Todo', wordIds: all }],
  groups: [
    { id: 'a', title: 'A', parts: [{ id: 'a.1', wordIds: parts['a.1'] }, { id: 'a.2', wordIds: parts['a.2'] }] },
    { id: 'b', title: 'B', parts: [{ id: 'b.1', wordIds: parts['b.1'] }] },
  ],
  starterGroupIds: ['a'],
});

async function installed(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await importPack(db, pack, new Date('2026-01-01T00:00:00.000Z'));
  return db;
}

const unlock = (partId: string, source: UnlockSource): PartUnlock => ({
  id: `${partId}-${source}`,
  packId: PACK,
  packVersion: 1,
  partId: `${PACK}/${partId}`,
  source,
  unlockedAt: '2026-01-01T10:00:00.000Z',
  localDate: '2026-01-01',
  deviceId: 'device-a',
});

async function answer(db: SqlDatabase, wordId: string, localDate: string, correct = 1, rating: string | null = 'good') {
  await db.runAsync(
    `INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms, answered_at,
       local_date, device_id, target_language, learner_language, pack_version)
     VALUES (?, ?, 'word-match', ?, ?, 0, 900, ?, ?, 'device-a', 'en', 'es', 1)`,
    [`${wordId}-${localDate}-${correct}-${rating}`, wordId, rating, correct, `${localDate}T10:00:00.000Z`, localDate],
  );
}

const finishedParts = async (db: SqlDatabase) => [...(await loadKeyState(db, PACK)).finishedPartIds];

describe('loadKeyState', () => {
  it('learns a word only from right, rated answers on two different dates', async () => {
    const db = await installed();
    await openPart(db, unlock('a.1', 'starter'));
    for (const id of parts['a.1'].slice(0, 3)) {
      await answer(db, id, '2026-01-01');
      await answer(db, id, '2026-01-03');
    }
    const [fourth, fifth] = parts['a.1'].slice(3);
    // A wrong second answer, an unrated one and two on the same day: none of these learns a word.
    await answer(db, fourth, '2026-01-01');
    await answer(db, fourth, '2026-01-02', 0, 'again');
    await answer(db, fourth, '2026-01-03', 1, null);
    await answer(db, fifth, '2026-01-01');
    expect(await finishedParts(db)).toEqual([]);
    await answer(db, fourth, '2026-01-04');
    expect(await finishedParts(db)).toEqual([`${PACK}/a.1`]);
    expect((await loadKeyState(db, PACK)).keys).toBe(1);
  });
});

describe('openPart', () => {
  it('stores an unlock the rules allow and refuses the rest', async () => {
    const db = await installed();
    expect(await openPart(db, unlock('a.2', 'starter'))).toBe(false);
    expect(await openPart(db, unlock('a.1', 'starter'))).toBe(true);
    expect(await openPart(db, unlock('a.2', 'key'))).toBe(false);
    expect((await listUnuploadedPartUnlocks(db, 10)).map((row) => row.id)).toEqual(['a.1-starter']);
    expect((await loadKeyState(db, PACK)).nextPartIds).toEqual([`${PACK}/a.2`, `${PACK}/b.1`]);
  });
});
