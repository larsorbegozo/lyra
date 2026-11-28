import type { PartUnlock } from '@/core/keys';

import type { DownloadCursor, FetchPage } from './download-cursor';
import { migrate } from './migrate';
import { insertPartUnlock, listUnuploadedPartUnlocks } from './part-unlock-repository';
import { parseServerPartUnlock, restorePartUnlocks, uploadPendingPartUnlocks } from './part-unlock-sync';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

async function empty(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

const unlock = (id: string): PartUnlock => ({
  id,
  packId: 'en:es',
  packVersion: 9,
  partId: 'en:es/food.1',
  source: 'starter',
  unlockedAt: '2026-01-02T10:00:00.000Z',
  localDate: '2026-01-02',
  deviceId: 'device-a',
});

/** A row as the server sends it. */
const serverRow = (u: PartUnlock) => ({
  id: u.id,
  pack_id: u.packId,
  pack_version: u.packVersion,
  part_id: u.partId,
  source: u.source,
  unlocked_at: u.unlockedAt.replace('Z', '+00:00'),
  local_date: u.localDate,
  device_id: u.deviceId,
  received_at: '2026-01-02T11:00:00.000000+00:00',
});

const clock = () => new Date('2026-03-01T00:00:00.000Z');

describe('uploadPendingPartUnlocks', () => {
  it('sends each unlock once', async () => {
    const db = await empty();
    await insertPartUnlock(db, unlock('u1'));
    const send = jest.fn(async () => {});
    expect(await uploadPendingPartUnlocks(db, send, clock)).toBe(1);
    expect(await uploadPendingPartUnlocks(db, send, clock)).toBe(0);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('keeps an unlock waiting when the server cannot take it', async () => {
    const db = await empty();
    await insertPartUnlock(db, unlock('u1'));
    const send = async () => {
      throw new Error('offline');
    };
    await expect(uploadPendingPartUnlocks(db, send, clock)).rejects.toThrow('offline');
    expect(await listUnuploadedPartUnlocks(db, 10)).toEqual([unlock('u1')]);
  });
});

describe('restorePartUnlocks', () => {
  it('stores the account\'s unlocks as already uploaded and leaves a bad row out', async () => {
    const db = await empty();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const rows = [serverRow(unlock('u1')), { ...serverRow(unlock('u2')), source: 'bought' }];
    const fetchPage: FetchPage = async (after: DownloadCursor | null) => (after ? [] : rows);
    await restorePartUnlocks(db, 'user', fetchPage, clock);
    const stored = await db.getAllAsync<{ id: string; uploaded_at: string | null }>('SELECT id, uploaded_at FROM part_unlocks', []);
    expect(stored).toEqual([{ id: 'u1', uploaded_at: clock().toISOString() }]);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it('reads the server\'s row back into an unlock', () => {
    expect(parseServerPartUnlock(serverRow(unlock('u1')))).toEqual(unlock('u1'));
  });
});
