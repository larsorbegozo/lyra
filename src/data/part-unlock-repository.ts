import { UNLOCK_SOURCES, canOpen, keyState } from '@/core/keys';
import type { GroupParts, KeyState, PartUnlock } from '@/core/keys';

import { loadLearnedWordIds } from './learned-words';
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

/** A group with its title (in the learner's language), as the screens that name it need. */
export interface TitledGroup extends GroupParts {
  title: string;
}

/** The pack's groups, each with its title and its parts in the order they open and the ids of their words. */
async function loadGroupParts(db: SqlDatabase, packId: string): Promise<TitledGroup[]> {
  const rows = await db.getAllAsync<{ group_id: string; title: string; suggested: number; part_id: string; word_id: string }>(
    `SELECT p.group_id, g.title, g.suggested, p.id AS part_id, w.id AS word_id
       FROM word_parts p
       JOIN word_groups g ON g.id = p.group_id
       JOIN words w ON w.part_id = p.id AND w.deleted_at IS NULL
      WHERE p.pack_id = ? AND p.deleted_at IS NULL AND g.deleted_at IS NULL
      ORDER BY g.position, p.position, w.position`,
    [packId],
  );
  const groups = new Map<string, { title: string; suggested: boolean; parts: Map<string, string[]> }>();
  for (const { group_id, title, suggested, part_id, word_id } of rows) {
    const group = groups.get(group_id) ?? { title, suggested: suggested === 1, parts: new Map<string, string[]>() };
    groups.set(group_id, group);
    group.parts.set(part_id, [...(group.parts.get(part_id) ?? []), word_id]);
  }
  return [...groups].map(([id, { title, suggested, parts }]) => ({
    id,
    title,
    suggested,
    parts: [...parts].map(([partId, wordIds]) => ({ id: partId, wordIds })),
  }));
}

/** A pack's groups, the key state derived from them, its unlocks and its learned words, and those learned words. */
export async function loadPackKeys(
  db: SqlDatabase,
  packId: string,
): Promise<{ groups: TitledGroup[]; state: KeyState; learned: ReadonlySet<string> }> {
  const [rows, groups, learned] = await Promise.all([
    db.getAllAsync<PartUnlockRow>(`SELECT ${COLUMNS} FROM part_unlocks WHERE pack_id = ?`, [packId]),
    loadGroupParts(db, packId),
    loadLearnedWordIds(db, packId),
  ]);
  return { groups, state: keyState(groups, rows.map(unlockFromRow), learned), learned };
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

/** What a starter unlock needs besides its part: everything `PartUnlock` has, one id per group chosen. */
export interface StarterChoice {
  packId: string;
  packVersion: number;
  groupIds: readonly string[];
  /** Fresh unlock ids, at least one per group. */
  ids: readonly string[];
  deviceId: string;
  unlockedAt: string;
  localDate: string;
}

/**
 * Opens the next part of each chosen group with a free pick (`starter`), in one transaction. Does nothing once the learner
 * has chosen for this pack (a `starter` or `placement` unlock exists), so running it again is harmless. A group the rules
 * no longer allow is skipped.
 */
export async function openStarterParts(db: SqlDatabase, choice: StarterChoice): Promise<void> {
  await withWriteTransaction(db, async () => {
    const chosen = await db.getFirstAsync<{ id: string }>(
      "SELECT id FROM part_unlocks WHERE pack_id = ? AND source != 'key' LIMIT 1",
      [choice.packId],
    );
    if (chosen !== null) return;
    for (const [index, groupId] of choice.groupIds.entries()) {
      const { groups, state } = await loadPackKeys(db, choice.packId);
      const parts = new Set(groups.find((group) => group.id === groupId)?.parts.map((part) => part.id));
      const partId = state.pickablePartIds.find((id) => parts.has(id));
      const id = choice.ids[index];
      if (partId === undefined || id === undefined || !canOpen(state, partId, 'starter')) continue;
      await insertPartUnlock(db, {
        id,
        packId: choice.packId,
        packVersion: choice.packVersion,
        partId,
        source: 'starter',
        unlockedAt: choice.unlockedAt,
        localDate: choice.localDate,
        deviceId: choice.deviceId,
      });
    }
  });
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
