// For tests only: a database with the bundled pack and its first `count` words taught.

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { openSessionRunner } from '@/features/games/session-runner';

export async function databaseWithTaughtWords(count: number): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  if (count === 0) return db;
  const runner = await openSessionRunner({ db, now: () => new Date('2026-01-02T10:00:00.000Z') });
  // A session teaches one step of the path, so taught words come in as many sessions as it takes. Each new word is asked
  // in three rounds; the last one schedules it.
  let taught = 0;
  while (taught < count) {
    let session = await runner.begin({ kind: 'aprender', size: (count - taught) * 3 });
    const words = new Set(session.queue.map((item) => item.wordId));
    if (words.size === 0) throw new Error('Not enough new words for the test.');
    while (session.queue.length > 0) {
      const [item] = session.queue;
      session = await runner.submit(session, {
        wordId: item!.wordId,
        correct: true,
        exerciseType: 'choose-meaning',
        recallKind: 'recognition',
        hintsUsed: 0,
        responseTimeMs: 900,
      });
    }
    taught += words.size;
  }
  return db;
}
