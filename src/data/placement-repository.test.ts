import type { Placement } from '@/core/placement';

import { migrate } from './migrate';
import { insertPlacement, listUnuploadedPlacements, loadPlacement } from './placement-repository';
import { parseServerPlacement, restorePlacements, uploadPendingPlacements } from './placement-sync';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';

async function empty(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

const placement = (id: string, decidedAt: string, over: Partial<Placement> = {}): Placement => ({
  id,
  packId: 'en:es',
  packVersion: 7,
  startChapterId: 'en:es/food-2',
  source: 'test',
  decidedAt,
  localDate: decidedAt.slice(0, 10),
  deviceId: 'device-a',
  ...over,
});

/** A row as the server sends it. */
const serverRow = (p: Placement) => ({
  id: p.id,
  pack_id: p.packId,
  pack_version: p.packVersion,
  start_chapter_id: p.startChapterId,
  source: p.source,
  decided_at: p.decidedAt.replace('Z', '+00:00'),
  local_date: p.localDate,
  device_id: p.deviceId,
});

const clock = () => new Date('2026-03-01T00:00:00.000Z');

describe('placements', () => {
  it('has none before one is decided, and then the latest of each pack wins', async () => {
    const db = await empty();
    expect(await loadPlacement(db, 'en:es')).toBeNull();
    await insertPlacement(db, placement('b', '2026-02-02T10:00:00.000Z', { startChapterId: 'en:es/home-1' }));
    await insertPlacement(db, placement('a', '2026-02-01T10:00:00.000Z'));
    await insertPlacement(db, placement('c', '2026-02-03T10:00:00.000Z', { packId: 'fr:es' }));
    expect((await loadPlacement(db, 'en:es'))?.id).toBe('b');
    expect((await loadPlacement(db, 'fr:es'))?.id).toBe('c');
  });

  it('uploads what the server does not have once, and again nothing', async () => {
    const db = await empty();
    await insertPlacement(db, placement('a', '2026-02-01T10:00:00.000Z'));
    const send = jest.fn(() => Promise.resolve());
    await uploadPendingPlacements(db, send, clock);
    await uploadPendingPlacements(db, send, clock);
    expect(send).toHaveBeenCalledTimes(1);
    expect(await listUnuploadedPlacements(db)).toEqual([]);
  });

  it('keeps them waiting when the server refuses', async () => {
    const db = await empty();
    await insertPlacement(db, placement('a', '2026-02-01T10:00:00.000Z'));
    await expect(uploadPendingPlacements(db, () => Promise.reject(new Error('offline')), clock)).rejects.toThrow('offline');
    expect(await listUnuploadedPlacements(db)).toHaveLength(1);
  });

  it('restores the account placements, leaving out a bad row and keeping what is already here', async () => {
    const db = await empty();
    await insertPlacement(db, placement('a', '2026-02-01T10:00:00.000Z'));
    const newer = placement('b', '2026-02-05T10:00:00.000Z', { source: 'manual', startChapterId: 'en:es/home-1' });
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const rows = [serverRow(newer), serverRow(placement('a', '2026-02-01T10:00:00.000Z')), { id: 'x' }];
    await restorePlacements(db, () => Promise.resolve(rows), clock);
    await restorePlacements(db, () => Promise.resolve(rows), clock);
    expect(await loadPlacement(db, 'en:es')).toEqual(newer);
    expect(await listUnuploadedPlacements(db)).toEqual([]);
    warn.mockRestore();
  });

  it('refuses a server row with an unknown source or a bad date', () => {
    const base = serverRow(placement('a', '2026-02-01T10:00:00.000Z'));
    expect(() => parseServerPlacement({ ...base, source: 'guess' })).toThrow();
    expect(() => parseServerPlacement({ ...base, decided_at: 'soon' })).toThrow();
    expect(() => parseServerPlacement({ ...base, pack_version: 0 })).toThrow();
    expect(() => parseServerPlacement(null)).toThrow();
    expect(parseServerPlacement(base).decidedAt).toBe('2026-02-01T10:00:00.000Z');
  });
});
