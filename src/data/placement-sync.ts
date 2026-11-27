import { PLACEMENT_SOURCES } from '@/core/placement';
import type { Placement } from '@/core/placement';

import { insertPlacement, listUnuploadedPlacements, markPlacementsUploaded } from './placement-repository';
import { serverRow } from './server-row';
import type { SqlDatabase } from './sql-database';
import { withWriteTransaction } from './write-transaction';

/** Hands placements to the server and resolves once the server has them. Rejects when it could not. */
export type SendPlacements = (placements: readonly Placement[]) => Promise<void>;

/** Reads the account's most recent placements from the server, as rows not yet checked. */
export type FetchPlacements = () => Promise<unknown[]>;

/**
 * Sends the placements the server has not received. Sending one twice is harmless (the server ignores an id it already
 * has), so a crash before marking them only means they go up again.
 */
export async function uploadPendingPlacements(db: SqlDatabase, send: SendPlacements, now: () => Date): Promise<void> {
  const pending = await listUnuploadedPlacements(db);
  if (pending.length === 0) return;
  await send(pending);
  await withWriteTransaction(db, () =>
    markPlacementsUploaded(db, pending.map((placement) => placement.id), now().toISOString()),
  );
}

/** Checks a placement from the server before it is trusted. Throws when anything is off. */
export function parseServerPlacement(row: unknown): Placement {
  const { field, text, whole, timestamp, localDate } = serverRow(row, 'a placement');
  const source = PLACEMENT_SOURCES.find((candidate) => candidate === field('source'));
  if (source === undefined) throw new Error('Placement field "source" is not known.');
  return {
    id: text('id'),
    packId: text('pack_id'),
    packVersion: whole('pack_version', 1),
    startChapterId: text('start_chapter_id'),
    source,
    decidedAt: timestamp('decided_at'),
    localDate: localDate('local_date'),
    deviceId: text('device_id'),
  };
}

/**
 * Brings the account's placements onto this phone (a new phone keeps its start point). One bad row is left out instead
 * of failing the rest; rows the phone already has stay as they are and count as uploaded.
 */
export async function restorePlacements(db: SqlDatabase, fetch: FetchPlacements, now: () => Date): Promise<void> {
  const placements = (await fetch()).flatMap((row) => {
    try {
      return [parseServerPlacement(row)];
    } catch (error) {
      console.warn('A placement from the server was left out.', error);
      return [];
    }
  });
  if (placements.length === 0) return;
  await withWriteTransaction(db, async () => {
    for (const placement of placements) await insertPlacement(db, placement);
    await markPlacementsUploaded(db, placements.map((placement) => placement.id), now().toISOString());
  });
}
