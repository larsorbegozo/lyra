import { answer, createScheduler } from '@/core/learning';
import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { loadWordPackInfo, saveAnswer } from '@/data/review-repository';
import { QUICK_CHECK_EXERCISE } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { listAllWords, listChapters } from '@/data/word-repository';
import { loadPlacementPack, recordPlacement } from '@/features/placement/start-point';

import { loadSky } from './load-sky';

async function database() {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  return db;
}

/** Answers the first word of a chapter right. */
async function study(db: SqlDatabase, chapter: number, at: string, exerciseType = 'choose-meaning') {
  const chapterId = (await listChapters(db))[chapter]!.id;
  const word = (await listAllWords(db)).find((candidate) => candidate.chapterId === chapterId)!;
  const { event, card } = answer(
    await createScheduler(),
    null,
    { wordId: word.id, exerciseType, recallKind: 'recognition', correct: true, hintsUsed: 0, responseTimeMs: 900 },
    { eventId: `${chapter}-${at}`, at: new Date(at), localDate: at.slice(0, 10), deviceId: 'd', ...(await loadWordPackInfo(db, word.id)) },
  );
  await saveAnswer(db, event, card);
}

describe('the current chapter of the sky', () => {
  it('stays at the start of a placed learner until something is taught after the placement', async () => {
    const db = await database();
    await study(db, 1, '2026-01-02T10:00:00.000Z');
    expect((await loadSky(db)).current).toBe(1);

    const pack = await loadPlacementPack(db);
    await recordPlacement(db, pack, pack.chapters[6]!.id, 'test', new Date('2026-01-03T10:00:00.000Z'));
    expect((await loadSky(db)).current).toBe(6);

    // A check of an earlier chapter does not move the learner back.
    await study(db, 4, '2026-01-04T10:00:00.000Z', QUICK_CHECK_EXERCISE);
    expect((await loadSky(db)).current).toBe(6);

    await study(db, 8, '2026-01-05T10:00:00.000Z');
    expect((await loadSky(db)).current).toBe(8);
  });
});
