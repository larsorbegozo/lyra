import { UNLOCK_SOURCES } from '@/core/keys';
import type { PartUnlock } from '@/core/keys';

import { DOWNLOAD_PAGE_SIZE, readAfterCursor } from './download-cursor';
import type { FetchPage } from './download-cursor';
import { UPLOAD_BATCH_SIZE, uploadInBatches } from './event-upload';
import { insertPartUnlock, listUnuploadedPartUnlocks, markPartUnlocksUploaded } from './part-unlock-repository';
import { serverRow } from './server-row';
import type { SqlDatabase } from './sql-database';

/** Hands unlocks to the server and resolves once the server has them. Rejects when it could not. */
export type SendPartUnlocks = (unlocks: readonly PartUnlock[]) => Promise<void>;

/** Sends the unlocks the server has not received (`uploadInBatches`). */
export function uploadPendingPartUnlocks(
  db: SqlDatabase,
  send: SendPartUnlocks,
  now: () => Date,
  batchSize: number = UPLOAD_BATCH_SIZE,
): Promise<number> {
  return uploadInBatches(
    (limit) => listUnuploadedPartUnlocks(db, limit),
    send,
    (ids) => markPartUnlocksUploaded(db, ids, now().toISOString()),
    batchSize,
  );
}

/** Checks an unlock from the server before it is trusted. Throws when anything is off. */
export function parseServerPartUnlock(row: unknown): PartUnlock {
  const { field, text, whole, timestamp, localDate } = serverRow(row, 'a part unlock');
  const source = UNLOCK_SOURCES.find((candidate) => candidate === field('source'));
  if (source === undefined) throw new Error('Part unlock field "source" is not known.');
  return {
    id: text('id'),
    packId: text('pack_id'),
    packVersion: whole('pack_version', 1),
    partId: text('part_id'),
    source,
    unlockedAt: timestamp('unlocked_at'),
    localDate: localDate('local_date'),
    deviceId: text('device_id'),
  };
}

/**
 * Brings the account's unlocks onto this phone (a new phone keeps what was opened). One bad row is left out instead of
 * failing the rest; rows the phone already has stay as they are and count as uploaded.
 */
export async function restorePartUnlocks(
  db: SqlDatabase,
  userId: string,
  fetchPage: FetchPage,
  now: () => Date,
  pageSize: number = DOWNLOAD_PAGE_SIZE,
): Promise<void> {
  await readAfterCursor(db, userId, 'part_unlocks', fetchPage, pageSize, async (rows) => {
    const unlocks = rows.flatMap((row) => {
      try {
        return [parseServerPartUnlock(row)];
      } catch (error) {
        console.warn('A part unlock from the server was left out.', error);
        return [];
      }
    });
    for (const unlock of unlocks) await insertPartUnlock(db, unlock);
    await markPartUnlocksUploaded(db, unlocks.map((unlock) => unlock.id), now().toISOString());
  });
}
