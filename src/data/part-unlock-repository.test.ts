import type { PartUnlock, UnlockSource } from '@/core/keys';
import { parsePack } from '@/core/packs';

import { importPack } from './import-pack';
import { migrate } from './migrate';
import { listUnuploadedPartUnlocks, loadKeyState, openPart, openStarterParts } from './part-unlock-repository';
import { listStartingGroups } from './word-repository';
import { loadSessionCandidates, loadWaitingWork } from './session-candidates';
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
    { id: 'a', title: 'A', subtitle: 'A', parts: [{ id: 'a.1', wordIds: parts['a.1'] }, { id: 'a.2', wordIds: parts['a.2'] }] },
    { id: 'b', title: 'B', subtitle: 'B', parts: [{ id: 'b.1', wordIds: parts['b.1'] }] },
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

  it('teaches the next step of the path once every word of a step has a rated answer', async () => {
    const db = await installed();
    expect(await newIds(db)).toEqual(parts['a.1']);
    for (const id of parts['a.1']) await answer(db, id, '2026-01-01');
    // The path moves on to the first part of the next group (teaching order) without any key.
    expect(await newIds(db)).toEqual(parts['b.1']);
  });

  it('keeps the suggested part open for a learner who studied it before spending a free pick', async () => {
    const db = await installed();
    // Unrated answers (the placement test) are not studying.
    await answer(db, parts['a.1'][0], '2025-12-30', 1, null);
    await answer(db, parts['a.1'][0], '2025-12-31');
    expect(await openPart(db, unlock('b.1', 'starter'))).toBe(true);
    expect([...(await loadKeyState(db, PACK)).openPartIds]).toEqual([`${PACK}/a.1`, `${PACK}/b.1`]);
  });

  it('closes the suggested part nobody chose when the first rated answer came after the pick', async () => {
    const db = await installed();
    await answer(db, parts['a.1'][0], '2025-12-31', 1, null);
    expect(await openPart(db, unlock('b.1', 'starter'))).toBe(true);
    expect([...(await loadKeyState(db, PACK)).openPartIds]).toEqual([`${PACK}/b.1`]);
  });
});

async function study(db: SqlDatabase, wordId: string, localDate: string, correct: number) {
  await answer(db, wordId, localDate, correct, correct ? 'good' : 'again');
  await db.runAsync(
    `INSERT INTO cards (word_id, phase, due_at, last_review_at, reps, lapses, memory)
     VALUES (?, 'review', '2026-02-01T00:00:00.000Z', ?, 1, 0, '{}') ON CONFLICT (word_id) DO NOTHING`,
    [wordId, `${localDate}T10:00:00.000Z`],
  );
}

const candidates = (db: SqlDatabase, at: string) => loadSessionCandidates(db, new Date(at), 50);
const newIds = async (db: SqlDatabase) => (await candidates(db, '2026-01-02T12:00:00.000Z')).newWords.map((word) => word.wordId);

describe('openStarterParts', () => {
  const choose = (db: SqlDatabase, groupIds: string[]) =>
    openStarterParts(
      db,
      { packId: PACK, packVersion: 1, groupIds: groupIds.map((id) => `${PACK}/${id}`) },
      new Date('2026-01-01T10:00:00.000Z'),
    );

  it('opens the first part of each chosen group, which ends the suggested parts nobody chose', async () => {
    const db = await installed();
    await choose(db, ['b']);
    const state = await loadKeyState(db, PACK);
    expect([...state.openPartIds]).toEqual([`${PACK}/b.1`]);
    expect(state.freePicks).toBe(1);
    expect((await listUnuploadedPartUnlocks(db, 10)).map((row) => row.source)).toEqual(['starter']);
  });

  it('does nothing once the learner has chosen, so running it again is harmless', async () => {
    const db = await installed();
    await choose(db, ['a']);
    await choose(db, ['b']);
    expect([...(await loadKeyState(db, PACK)).openPartIds]).toEqual([`${PACK}/a.1`]);
  });

  it('skips a group it may not open and stops at the free picks', async () => {
    const db = await installed();
    await choose(db, ['missing', 'a', 'b']);
    expect([...(await loadKeyState(db, PACK)).openPartIds].sort()).toEqual([`${PACK}/a.1`, `${PACK}/b.1`]);
  });
});

describe('listStartingGroups', () => {
  it('lists the groups in order with their subtitles and which are suggested', async () => {
    const db = await installed();
    expect(await listStartingGroups(db)).toEqual([
      { id: `${PACK}/a`, title: 'A', subtitle: 'A', suggested: true },
      { id: `${PACK}/b`, title: 'B', subtitle: 'B', suggested: false },
    ]);
  });
});

describe('loadSessionCandidates: open parts', () => {
  it('teaches from the first part of the suggested groups while nothing has been opened', async () => {
    const db = await installed();
    expect(await newIds(db)).toEqual(parts['a.1']);
  });

  it('teaches the first step of the path, not the parts that were opened', async () => {
    const db = await installed();
    await openPart(db, unlock('b.1', 'starter'));
    expect(await newIds(db)).toEqual(parts['a.1']);
    const [first] = (await candidates(db, '2026-01-02T12:00:00.000Z')).newWords;
    expect(first.groupId).toBe(`${PACK}/a`);
  });

  it('does not count an unrated answer as having introduced a word, so its step is still taught', async () => {
    const db = await installed();
    await answer(db, parts['a.1'][0], '2026-01-01', 1, null);
    expect(await newIds(db)).toEqual(parts['a.1']);
  });
});

describe('loadSessionCandidates: next-day words', () => {
  const [right, wrong] = parts['a.1'];

  it('brings a word back from the next local date until it is right on two days', async () => {
    const db = await installed();
    await study(db, right, '2026-01-02', 1);
    await study(db, wrong, '2026-01-02', 0);
    expect((await candidates(db, '2026-01-02T12:00:00.000Z')).nextDayWordIds).toEqual([]);
    expect([...(await candidates(db, '2026-01-03T12:00:00.000Z')).nextDayWordIds].sort()).toEqual([right, wrong].sort());
    await answer(db, right, '2026-01-03');
    await answer(db, wrong, '2026-01-03');
    expect((await candidates(db, '2026-01-04T12:00:00.000Z')).nextDayWordIds).toEqual([wrong]);
  });

  it('leaves a word already due to the due reviews', async () => {
    const db = await installed();
    await study(db, right, '2026-01-02', 1);
    const after = await candidates(db, '2026-02-02T12:00:00.000Z');
    expect([after.dueWordIds, after.nextDayWordIds]).toEqual([[right], []]);
  });

  it('counts such a word as waiting from the next day for the reminder', async () => {
    const db = await installed();
    await study(db, right, '2026-01-02', 1);
    expect((await loadWaitingWork(db)).dueAts).toEqual([new Date(2026, 0, 3).toISOString()]);
  });
});
