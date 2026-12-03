import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { openSessionRunner } from '@/features/games/session-runner';

// What the tests of the quest screens start from.

export async function installedDatabase(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  return db;
}

/** Answers a short session right, to the end. */
export async function study(db: SqlDatabase): Promise<void> {
  const runner = await openSessionRunner({ db, now: () => new Date() });
  let state = await runner.begin({ kind: 'aprender', size: 3 });
  for (const item of [...state.queue]) {
    state = await runner.submit(state, {
      wordId: item.wordId,
      exerciseType: 'choose-meaning',
      recallKind: 'recognition',
      correct: true,
      hintsUsed: 0,
      responseTimeMs: 800,
    });
  }
  await runner.finish(state);
}
