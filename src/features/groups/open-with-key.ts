import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { openPart } from '@/data/part-unlock-repository';
import type { SqlDatabase } from '@/data/sql-database';

/** Spends a key on a part and says whether it did: not when the rules no longer allow it. */
export async function openWithKey(
  db: SqlDatabase,
  part: { packId: string; packVersion: number; partId: string },
  now: Date,
): Promise<boolean> {
  const [id, deviceId] = await Promise.all([newId(db, now), getDeviceId(db, now)]);
  return openPart(db, {
    ...part,
    id,
    deviceId,
    source: 'key',
    unlockedAt: now.toISOString(),
    localDate: localDateOf(now),
  });
}
