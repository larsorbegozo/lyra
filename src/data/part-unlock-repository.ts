import { UNLOCK_SOURCES, canOpen, keyState, starterPartIds } from '@/core/keys';
import type { GroupParts, KeyState, PartUnlock } from '@/core/keys';
import type { Placement } from '@/core/placement';
import { localDateOf } from '@/core/time/local-date';

import { getDeviceId } from './device';
import { loadPackHistory } from './learned-words';
import { newId } from './new-id';
import { insertPlacement } from './placement-repository';
import type { SqlDatabase } from './sql-database';
import { withWriteTransaction } from './write-transaction';

// The parts the learner has opened (`part_unlocks`) and the key state derived from them. Rows are only added;
// `uploaded_at` is set once the server has one.

interface PartUnlockRow {
  id: string;
  pack_id: string;
  pack_version: number;
  part_id: string;
  source: string;
  unlocked_at: string;
  local_date: string;
  device_id: string;
}

const COLUMNS = 'id, pack_id, pack_version, part_id, source, unlocked_at, local_date, device_id';

function unlockFromRow(row: PartUnlockRow): PartUnlock {
  const source = UNLOCK_SOURCES.find((candidate) => candidate === row.source);
  if (source === undefined) throw new Error(`Stored unlock source "${row.source}" is not known.`);
  return {
    id: row.id,
    packId: row.pack_id,
    packVersion: row.pack_version,
    partId: row.part_id,
    source,
    unlockedAt: row.unlocked_at,
    localDate: row.local_date,
    deviceId: row.device_id,
  };
}

/** Adds an unlock. An id already stored is left as it is, so reading the same one from the server twice is harmless. */
export async function insertPartUnlock(db: SqlDatabase, unlock: PartUnlock): Promise<void> {
  await db.runAsync(`INSERT INTO part_unlocks (${COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`, [
    unlock.id,
    unlock.packId,
    unlock.packVersion,
    unlock.partId,
    unlock.source,
    unlock.unlockedAt,
    unlock.localDate,
    unlock.deviceId,
  ]);
}

/** A group with its title and subtitle (in the learner's language), as the screens that name it need. */
export interface TitledGroup extends GroupParts {
  title: string;
  /** Null for a pack installed before groups had one. */
  subtitle: string | null;
  /** Keys of its look, null for a pack installed before groups had one. */
  color: string | null;
  icon: string | null;
}

/** The pack's groups, each with its title and its parts in the order they open and the ids of their words. */
async function loadGroupParts(db: SqlDatabase, packId: string): Promise<TitledGroup[]> {
  type Row = {
    group_id: string;
    title: string;
    subtitle: string | null;
    color: string | null;
    icon: string | null;
    suggested: number;
    part_id: string;
  };
  const rows = await db.getAllAsync<Row & { word_id: string }>(
    `SELECT p.group_id, g.title, g.subtitle, g.color, g.icon, g.suggested, p.id AS part_id, w.id AS word_id
       FROM word_parts p
       JOIN word_groups g ON g.id = p.group_id
       JOIN words w ON w.part_id = p.id AND w.deleted_at IS NULL
      WHERE p.pack_id = ? AND p.deleted_at IS NULL AND g.deleted_at IS NULL
      ORDER BY g.position, p.position, w.position`,
    [packId],
  );
  const groups = new Map<string, Omit<TitledGroup, 'id' | 'parts'> & { parts: Map<string, string[]> }>();
  for (const { group_id, title, subtitle, color, icon, suggested, part_id, word_id } of rows) {
    const parts = new Map<string, string[]>();
    const group = groups.get(group_id) ?? { title, subtitle, color, icon, suggested: suggested === 1, parts };
    groups.set(group_id, group);
    group.parts.set(part_id, [...(group.parts.get(part_id) ?? []), word_id]);
  }
  return [...groups].map(([id, { title, subtitle, color, icon, suggested, parts }]) => ({
    id,
    title,
    subtitle,
    color,
    icon,
    suggested,
    parts: [...parts].map(([partId, wordIds]) => ({ id: partId, wordIds })),
  }));
}

/** A pack's groups and every unlock stored for it. */
export async function loadPackParts(
  db: SqlDatabase,
  packId: string,
): Promise<{ groups: TitledGroup[]; unlocks: PartUnlock[] }> {
  const [rows, groups] = await Promise.all([
    db.getAllAsync<PartUnlockRow>(`SELECT ${COLUMNS} FROM part_unlocks WHERE pack_id = ?`, [packId]),
    loadGroupParts(db, packId),
  ]);
  return { groups, unlocks: rows.map(unlockFromRow) };
}

/** A pack's groups, the key state derived from them, its unlocks and its learned words, and those learned words. */
export async function loadPackKeys(
  db: SqlDatabase,
  packId: string,
): Promise<{ groups: TitledGroup[]; state: KeyState; learned: ReadonlySet<string> }> {
  const [{ groups, unlocks }, history] = await Promise.all([loadPackParts(db, packId), loadPackHistory(db, packId)]);
  return { groups, state: keyState(groups, unlocks, history), learned: history.learned };
}

export const loadKeyState = async (db: SqlDatabase, packId: string): Promise<KeyState> =>
  (await loadPackKeys(db, packId)).state;

/**
 * Opens a part when the rules allow it and says whether it did. Checked and written in one transaction, so a double tap
 * cannot spend one key twice.
 */
export async function openPart(db: SqlDatabase, unlock: PartUnlock): Promise<boolean> {
  let opened = false;
  await withWriteTransaction(db, async () => {
    if (!canOpen(await loadKeyState(db, unlock.packId), unlock.partId, unlock.source)) return;
    await insertPartUnlock(db, unlock);
    opened = true;
  });
  return opened;
}

/** Adds one unlock per part, each with its own id, otherwise alike. Runs inside the caller's transaction. */
async function insertUnlocks(
  db: SqlDatabase,
  shared: Omit<PartUnlock, 'id' | 'partId'>,
  partIds: readonly string[],
): Promise<void> {
  for (const partId of partIds) {
    await insertPartUnlock(db, { ...shared, id: await newId(db, new Date(shared.unlockedAt)), partId });
  }
}

/**
 * Opens the next part of each chosen group with a free pick (`starter`), checked and written in one transaction. Does
 * nothing once a free pick was used for this pack, so running it again is harmless (`starterPartIds` has the rules).
 */
export async function openStarterParts(
  db: SqlDatabase,
  choice: { packId: string; packVersion: number; groupIds: readonly string[] },
  now: Date,
): Promise<void> {
  await withWriteTransaction(db, async () => {
    const { groups, state } = await loadPackKeys(db, choice.packId);
    if (state.picked) return;
    const shared = {
      packId: choice.packId,
      packVersion: choice.packVersion,
      source: 'starter' as const,
      unlockedAt: now.toISOString(),
      localDate: localDateOf(now),
      deviceId: await getDeviceId(db, now),
    };
    await insertUnlocks(db, shared, starterPartIds(groups, state, choice.groupIds));
  });
}

/**
 * Stores the placement test's result and opens, as `placement`, each of its parts with nothing stored yet, in one
 * transaction. Says how many it opened.
 */
export async function savePlacementResult(db: SqlDatabase, placement: Placement, partIds: readonly string[]): Promise<number> {
  let opened = 0;
  await withWriteTransaction(db, async () => {
    const rows = await db.getAllAsync<{ part_id: string }>('SELECT part_id FROM part_unlocks WHERE pack_id = ?', [
      placement.packId,
    ]);
    const stored = new Set(rows.map((row) => row.part_id));
    const added = partIds.filter((id) => !stored.has(id));
    const { packId, packVersion, decidedAt, localDate, deviceId } = placement;
    await insertPlacement(db, placement);
    await insertUnlocks(db, { packId, packVersion, source: 'placement', unlockedAt: decidedAt, localDate, deviceId }, added);
    opened = added.length;
  });
  return opened;
}

/** The oldest unlocks the server has not received, at most `limit`. */
export async function listUnuploadedPartUnlocks(db: SqlDatabase, limit: number): Promise<PartUnlock[]> {
  const rows = await db.getAllAsync<PartUnlockRow>(
    `SELECT ${COLUMNS} FROM part_unlocks WHERE uploaded_at IS NULL ORDER BY unlocked_at, id LIMIT ?`,
    [limit],
  );
  return rows.map(unlockFromRow);
}

export async function markPartUnlocksUploaded(db: SqlDatabase, ids: readonly string[], uploadedAt: string): Promise<void> {
  if (ids.length === 0) return;
  await db.runAsync(
    `UPDATE part_unlocks SET uploaded_at = ? WHERE uploaded_at IS NULL AND id IN (${ids.map(() => '?').join(', ')})`,
    [uploadedAt, ...ids],
  );
}
