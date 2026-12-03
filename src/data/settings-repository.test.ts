import { migrate } from './migrate';
import {
  cleanProfileName,
  loadPreferences,
  loadProfile,
  loadProfileRecord,
  PROFILE_NAME_MAX,
  saveProfile,
  loadSessionSize,
  loadStartingGroupIds,
  loadThemeChoice,
  savePreference,
  saveSessionSize,
  saveStartingGroupIds,
  saveThemeChoice,
  loadQuestsSeen,
  saveQuestsSeen,
} from './settings-repository';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

const now = new Date('2026-02-01T09:00:00.000Z');

async function database(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

describe('session size setting', () => {
  it('is 20 until the learner picks one', async () => {
    expect(await loadSessionSize(await database())).toBe(20);
  });

  it('keeps the latest choice', async () => {
    const db = await database();
    await saveSessionSize(db, 30, now);
    await saveSessionSize(db, 10, now);
    expect(await loadSessionSize(db)).toBe(10);
  });

  it('falls back to the default for a size that is not offered', async () => {
    const db = await database();
    await db.execAsync(
      `INSERT INTO local_settings (key, value, updated_at) VALUES ('session_size', '25', '2026-01-01T00:00:00.000Z')`,
    );
    expect(await loadSessionSize(db)).toBe(20);
  });
});

describe('theme choice', () => {
  it('follows the phone until the learner picks one, and keeps the latest', async () => {
    const db = await database();
    expect(await loadThemeChoice(db)).toBe('system');
    await saveThemeChoice(db, 'dark', now);
    await saveThemeChoice(db, 'light', now);
    expect(await loadThemeChoice(db)).toBe('light');
  });

  it('follows the phone for a value that is not offered', async () => {
    const db = await database();
    await db.execAsync(
      `INSERT INTO local_settings (key, value, updated_at) VALUES ('theme', 'sepia', '2026-01-01T00:00:00.000Z')`,
    );
    expect(await loadThemeChoice(db)).toBe('system');
  });
});

describe('starting groups draft', () => {
  it('is null before choosing and keeps the latest choice', async () => {
    const db = await database();
    expect(await loadStartingGroupIds(db)).toBeNull();
    await saveStartingGroupIds(db, ['en:es/a', 'en:es/b'], now);
    expect(await loadStartingGroupIds(db)).toEqual(['en:es/a', 'en:es/b']);
  });

  it('reads a stored value that is not a list of ids as no choice', async () => {
    const db = await database();
    for (const value of ['nope', '[1, 2]', '{"a": 1}']) {
      await db.runAsync(
        `INSERT INTO local_settings (key, value, updated_at) VALUES ('starting_group_ids', ?, '2026-01-01T00:00:00.000Z')
         ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
        [value],
      );
      expect(await loadStartingGroupIds(db)).toBeNull();
    }
  });
});

describe('preferences', () => {
  it('are all on until the learner turns one off, and can be turned on again', async () => {
    const db = await database();
    expect(await loadPreferences(db)).toEqual({ listeningGames: true, haptics: true, sounds: true, newWordAudio: true });
    await savePreference(db, 'haptics', false, now);
    expect(await loadPreferences(db)).toEqual({ listeningGames: true, haptics: false, sounds: true, newWordAudio: true });
    await savePreference(db, 'haptics', true, now);
    expect((await loadPreferences(db)).haptics).toBe(true);
  });
});

describe('profile', () => {
  it('is an automatic avatar and no name until the learner chooses', async () => {
    expect(await loadProfile(await database())).toEqual({ name: '', avatar: 'auto', photo: null });
  });

  it('keeps the latest name and avatar', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Ana', avatar: 'constellation-3' }, now);
    await saveProfile(db, { name: 'Lars', avatar: 'constellation-5' }, now);
    expect(await loadProfile(db)).toEqual({ name: 'Lars', avatar: 'constellation-5', photo: null });
  });

  it('trims the name and cuts it at the longest, without splitting a character', async () => {
    const db = await database();
    await saveProfile(db, { name: `  ${'😀'.repeat(PROFILE_NAME_MAX + 5)}  `, avatar: 'auto' }, now);
    expect((await loadProfile(db)).name).toBe('😀'.repeat(PROFILE_NAME_MAX));
    expect(cleanProfileName('   ')).toBe('');
  });

  it('knows when it was chosen, and that nothing was before', async () => {
    const db = await database();
    expect(await loadProfileRecord(db)).toBeNull();
    await saveProfile(db, { name: 'Ana', avatar: 'auto' }, now);
    expect(await loadProfileRecord(db)).toEqual({ profile: { name: 'Ana', avatar: 'auto', photo: null }, updatedAt: now.toISOString() });
  });

  it('keeps a photo, leaves it alone when it is not given, and removes it with null', async () => {
    const db = await database();
    await saveProfile(db, { name: 'Ana', avatar: 'photo', photo: 'AAAA' }, now);
    expect((await loadProfile(db)).photo).toBe('AAAA');
    await saveProfile(db, { name: 'Ana', avatar: 'auto' }, now);
    expect(await loadProfile(db)).toEqual({ name: 'Ana', avatar: 'auto', photo: 'AAAA' });
    await saveProfile(db, { name: 'Ana', avatar: 'auto', photo: null }, now);
    expect((await loadProfile(db)).photo).toBeNull();
  });

  it('reads an avatar this version does not know as the automatic one', async () => {
    const db = await database();
    await db.runAsync("INSERT INTO local_settings (key, value, updated_at) VALUES ('profile_avatar', 'constellation-99', ?)", [
      now.toISOString(),
    ]);
    expect((await loadProfile(db)).avatar).toBe('auto');
  });
});

describe('what Misiones last showed', () => {
  it('is nothing at first and comes back as saved', async () => {
    const db = createTestDatabase();
    await migrate(db);
    expect(await loadQuestsSeen(db)).toEqual({});
    await saveQuestsSeen(db, { '2026-12-03/daily.sessions.1': 1 }, new Date());
    expect(await loadQuestsSeen(db)).toEqual({ '2026-12-03/daily.sessions.1': 1 });
  });

  it.each(['not json', '[1]', '7', 'null'])('reads %s as nothing seen', async (value) => {
    const db = createTestDatabase();
    await migrate(db);
    await db.runAsync("INSERT INTO local_settings (key, value, updated_at) VALUES ('quests_seen', ?, '2026-01-01')", [value]);
    expect(await loadQuestsSeen(db)).toEqual({});
  });

  it('leaves out what is not a number', async () => {
    const db = createTestDatabase();
    await migrate(db);
    await db.runAsync(
      `INSERT INTO local_settings (key, value, updated_at) VALUES ('quests_seen', '{"a":2,"b":"3"}', '2026-01-01')`,
      [],
    );
    expect(await loadQuestsSeen(db)).toEqual({ a: 2 });
  });
});
