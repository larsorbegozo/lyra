import { PLACEMENT_SOURCES } from '@/core/placement';
import type { Placement } from '@/core/placement';

import type { SqlDatabase } from './sql-database';
import { withWriteTransaction } from './write-transaction';

// Where teaching starts, per pack (`placements`). Rows are only added; `uploaded_at` is set once the server has one.

interface PlacementRow {
  id: string;
  pack_id: string;
  pack_version: number;
  start_chapter_id: string;
  source: string;
  decided_at: string;
  local_date: string;
  device_id: string;
}

const COLUMNS = 'id, pack_id, pack_version, start_chapter_id, source, decided_at, local_date, device_id';

function placementFromRow(row: PlacementRow): Placement {
  const source = PLACEMENT_SOURCES.find((candidate) => candidate === row.source);
  if (source === undefined) throw new Error(`Stored placement source "${row.source}" is not known.`);
  return {
    id: row.id,
    packId: row.pack_id,
    packVersion: row.pack_version,
    startChapterId: row.start_chapter_id,
    source,
    decidedAt: row.decided_at,
    localDate: row.local_date,
    deviceId: row.device_id,
  };
}

/** Adds a placement. An id already stored is left as it is, so reading the same one from the server twice is harmless. */
export async function insertPlacement(db: SqlDatabase, placement: Placement): Promise<void> {
  await db.runAsync(`INSERT INTO placements (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`, [
    placement.id,
    placement.packId,
    placement.packVersion,
    placement.startChapterId,
    placement.source,
    placement.decidedAt,
    placement.localDate,
    placement.deviceId,
  ]);
}

export function savePlacement(db: SqlDatabase, placement: Placement): Promise<void> {
  return withWriteTransaction(db, () => insertPlacement(db, placement));
}

/** The pack's current placement (its latest), or null when none was ever decided: teaching starts at the first chapter. */
export async function loadPlacement(db: SqlDatabase, packId: string): Promise<Placement | null> {
  const row = await db.getFirstAsync<PlacementRow>(
    `SELECT ${COLUMNS} FROM placements WHERE pack_id = ? ORDER BY decided_at DESC, id DESC LIMIT 1`,
    [packId],
  );
  return row ? placementFromRow(row) : null;
}

/** The placements the server has not received, oldest first. */
export async function listUnuploadedPlacements(db: SqlDatabase): Promise<Placement[]> {
  const rows = await db.getAllAsync<PlacementRow>(
    `SELECT ${COLUMNS} FROM placements WHERE uploaded_at IS NULL ORDER BY decided_at, id`,
    [],
  );
  return rows.map(placementFromRow);
}

export async function markPlacementsUploaded(db: SqlDatabase, ids: readonly string[], uploadedAt: string): Promise<void> {
  if (ids.length === 0) return;
  await db.runAsync(
    `UPDATE placements SET uploaded_at = ? WHERE uploaded_at IS NULL AND id IN (${ids.map(() => '?').join(', ')})`,
    [uploadedAt, ...ids],
  );
}
