import { parsePack } from '@/core/packs';

import { importPack } from './import-pack';
import { loadIntroducedAt } from './learned-words';
import { migrate } from './migrate';
import { createTestDatabase } from './test-database';

const PACK = 'en:es';
const ids = ['w-0', 'w-1', 'w-2'];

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
  words: ids.map((id) => ({ id, term: id, translations: [id] })),
  chapters: [{ id: 'all', title: 'Todo', wordIds: ids }],
  groups: [{ id: 'a', title: 'A', subtitle: 'A', parts: [{ id: 'a.1', wordIds: ids }] }],
  starterGroupIds: ['a'],
});

describe('loadIntroducedAt', () => {
  it('holds the words with a rated answer, right or wrong, and not those with only unrated ones', async () => {
    const db = createTestDatabase();
    await migrate(db);
    await importPack(db, pack, new Date('2026-01-01T00:00:00.000Z'));
    const answer = (wordId: string, rating: string | null, correct: number) =>
      db.runAsync(
        `INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms, answered_at,
           local_date, device_id, target_language, learner_language, pack_version)
         VALUES (?, ?, 'word-match', ?, ?, 0, 900, '2026-01-01T10:00:00.000Z', '2026-01-01', 'device-a', 'en', 'es', 1)`,
        [`${wordId}-${rating}`, wordId, rating, correct],
      );
    await answer('w-0', 'good', 1);
    await answer('w-1', 'again', 0);
    await answer('w-2', null, 1);
    expect([...(await loadIntroducedAt(db, PACK))].sort()).toEqual([
      ['w-0', '2026-01-01T10:00:00.000Z'],
      ['w-1', '2026-01-01T10:00:00.000Z'],
    ]);
    expect((await loadIntroducedAt(db, 'other:pack')).size).toBe(0);
  });
});
