import type { SupabaseClient } from '@supabase/supabase-js';

import { migrate } from '@/data/migrate';
import { claimPhone } from '@/data/phone-owner';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';

import { leaveAccount, takeOverPhone } from './leave-account';

jest.mock('@/features/reminders/request-reminders', () => ({ requestReminders: jest.fn() }));
jest.mock('./sync-pass', () => ({ createSyncPass: jest.fn() }));

const now = new Date('2026-12-16T10:00:00.000Z');

/** Like Supabase with `scope: 'local'`: the session goes even when the server cannot be told, unless `keepsSession`. */
function clientSignedInAs(userId: string, signOutError: Error | null = null, keepsSession = false) {
  let session: { user: { id: string } } | null = { user: { id: userId } };
  const signOut = jest.fn(async () => {
    if (!keepsSession) session = null;
    return { error: signOutError };
  });
  const client = {
    auth: { getSession: async () => ({ data: { session }, error: null }), signOut },
  } as unknown as SupabaseClient;
  return { client, signOut };
}

async function phoneOfA(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await claimPhone(db, 'a', now);
  await db.execAsync(`INSERT INTO placements (id, pack_id, pack_version, start_chapter_id, source, decided_at, local_date, device_id)
    VALUES ('x', 'p', 1, 'p/c1', 'test', '2026-01-02T10:00:00.000Z', '2026-01-02', 'd')`);
  return db;
}

const placements = async (db: SqlDatabase) => (await db.getAllAsync('SELECT id FROM placements', [])).length;

const uploads = (db: SqlDatabase) => () => async () => {
  await db.runAsync("UPDATE placements SET uploaded_at = '2026-12-16'", []);
  return true;
};
const offline = () => async (): Promise<boolean> => {
  throw new Error('Network request failed');
};

beforeEach(() => jest.spyOn(console, 'warn').mockImplementation(() => undefined));
afterEach(() => jest.restoreAllMocks());

describe('leaveAccount', () => {
  it('saves everything, signs out and leaves nothing of A for B', async () => {
    const db = await phoneOfA();
    const { client } = clientSignedInAs('a');
    expect(await leaveAccount(client, db, 'a', { discardUnsaved: false }, uploads(db))).toBe('signed-out');
    expect(await placements(db)).toBe(0);
    expect(await claimPhone(db, 'b', now)).toBe(true);
  });

  it.each([
    ['there is no connection', offline],
    ['the pass ends with something still waiting', () => async () => true],
  ])('stays signed in and removes nothing when %s', async (_name, pass) => {
    const db = await phoneOfA();
    const { client, signOut } = clientSignedInAs('a');
    expect(await leaveAccount(client, db, 'a', { discardUnsaved: false }, pass)).toBe('not-saved');
    expect(signOut).not.toHaveBeenCalled();
    expect(await placements(db)).toBe(1);
  });

  it('keeps what was studied while the sign-out was on its way', async () => {
    const db = await phoneOfA();
    const { client, signOut } = clientSignedInAs('a');
    const signOutNow = signOut.getMockImplementation();
    signOut.mockImplementation(async () => {
      await db.runAsync('UPDATE placements SET uploaded_at = NULL', []);
      return signOutNow!();
    });
    expect(await leaveAccount(client, db, 'a', { discardUnsaved: false }, uploads(db))).toBe('signed-out');
    expect(await placements(db)).toBe(1);
    expect(await claimPhone(db, 'b', now)).toBe(false);
  });

  it('removes unsaved progress only when the learner chose to lose it', async () => {
    const db = await phoneOfA();
    const { client } = clientSignedInAs('a');
    expect(await leaveAccount(client, db, 'a', { discardUnsaved: true }, offline)).toBe('signed-out');
    expect(await placements(db)).toBe(0);
  });

  it('removes nothing when signing out itself fails', async () => {
    const db = await phoneOfA();
    const { client } = clientSignedInAs('a', new Error('boom'), true);
    expect(await leaveAccount(client, db, 'a', { discardUnsaved: true }, offline)).toBe('unknown');
    expect(await placements(db)).toBe(1);
  });

  it.each([false, true])("leaves another account's phone as it is (discardUnsaved: %s)", async (discardUnsaved) => {
    const db = await phoneOfA();
    const { client } = clientSignedInAs('b');
    expect(await leaveAccount(client, db, 'b', { discardUnsaved }, offline)).toBe('signed-out');
    expect(await placements(db)).toBe(1);
  });

  it('erases when the session is gone even though the server could not be told', async () => {
    const db = await phoneOfA();
    const { client } = clientSignedInAs('a', new Error('Network request failed'));
    expect(await leaveAccount(client, db, 'a', { discardUnsaved: true }, offline)).toBe('signed-out');
    expect(await placements(db)).toBe(0);
  });
});

describe('takeOverPhone', () => {
  it('erases nothing on a phone that is already theirs', async () => {
    const db = await phoneOfA();
    await takeOverPhone(db, 'a');
    expect(await placements(db)).toBe(1);
  });

  it("erases A's progress so the phone can become B's", async () => {
    const db = await phoneOfA();
    await takeOverPhone(db, 'b');
    expect(await placements(db)).toBe(0);
    expect(await claimPhone(db, 'b', now)).toBe(true);
  });
});
