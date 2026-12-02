import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { openSessionRunner } from '@/features/games/session-runner';

import { loadCurrentLanguage, loadLanguageMenu } from './language-menu';

async function database(install: boolean): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  if (install) await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  return db;
}

/** Answers the first `count` words of an Aprender session right. */
async function answer(db: SqlDatabase, count: number) {
  const runner = await openSessionRunner({ db, now: () => new Date() });
  let session = await runner.begin({ kind: 'aprender', size: count });
  for (const item of session.queue.slice(0, count)) {
    session = await runner.submit(session, {
      wordId: item.wordId,
      exerciseType: 'word-match',
      recallKind: 'recognition',
      correct: true,
      hintsUsed: 0,
      responseTimeMs: 1000,
    });
  }
  await runner.finish(session);
}

describe('the language menu', () => {
  it('has nothing to show before a pack is installed', async () => {
    const db = await database(false);
    expect(await loadCurrentLanguage(db)).toBeNull();
    expect(await loadLanguageMenu(db)).toBeNull();
  });

  it('shows the installed pack as the current language, with the flag it names', async () => {
    const db = await database(true);
    expect(await loadCurrentLanguage(db)).toEqual({ targetLanguage: 'en', flag: 'us' });
    const menu = await loadLanguageMenu(db);
    expect(menu?.learnerLanguage).toBe('es');
    expect(menu?.started).toEqual([
      // Until the learner chooses, the suggested groups' first parts are the open ones.
      { packId: 'en:es', language: 'en', flag: 'us', stars: 0, groups: BUNDLED_PACKS[0]!.starterGroupIds.length },
    ]);
  });

  it('counts a started word as a lit star', async () => {
    const db = await database(true);
    await answer(db, 2);
    expect((await loadLanguageMenu(db))?.started[0]?.stars).toBe(2);
  });

  it('lists the languages to come for the learner language, leaving out the ones already installed', async () => {
    const menu = await loadLanguageMenu(await database(true));
    expect(menu?.upcoming.map((language) => language.language)).toEqual(['pt', 'fr', 'it', 'de']);
    expect(menu?.upcoming.map((language) => language.language)).not.toContain('en');
  });
});
