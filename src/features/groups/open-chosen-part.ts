import type { OpenablePart } from '@/core/keys';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { openPart } from '@/data/part-unlock-repository';
import type { SqlDatabase } from '@/data/sql-database';

/**
 * Opens the part the learner chose, spending what `source` says (a key or a free pick), and says whether it did: not when
 * the rules no longer allow it.
 */
export async function openChosenPart(
  db: SqlDatabase,
  part: OpenablePart & { packId: string; packVersion: number },
  now: Date,
): Promise<boolean> {
  const [id, deviceId] = await Promise.all([newId(db, now), getDeviceId(db, now)]);
  return openPart(db, {
    ...part,
    id,
    deviceId,
    unlockedAt: now.toISOString(),
    localDate: localDateOf(now),
  });
}
