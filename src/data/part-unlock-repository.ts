import { LEARNED_DATES, UNLOCK_SOURCES, canOpen, keyState } from '@/core/keys';
import type { GroupParts, KeyState, PartUnlock } from '@/core/keys';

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

/** The pack's groups, each with its parts in the order they open and the ids of their words. */
export async function loadGroupParts(db: SqlDatabase, packId: string): Promise<GroupParts[]> {
  const rows = await db.getAllAsync<{ group_id: string; suggested: number; part_id: string; word_id: string }>(
    `SELECT p.group_id, g.suggested, p.id AS part_id, w.id AS word_id
       FROM word_parts p
       JOIN word_groups g ON g.id = p.group_id
       JOIN words w ON w.part_id = p.id AND w.deleted_at IS NULL
      WHERE p.pack_id = ? AND p.deleted_at IS NULL AND g.deleted_at IS NULL
      ORDER BY g.position, p.position, w.position`,
    [packId],
  );
  const groups = new Map<string, { suggested: boolean; parts: Map<string, string[]> }>();
  for (const { group_id, suggested, part_id, word_id } of rows) {
    const group = groups.get(group_id) ?? { suggested: suggested === 1, parts: new Map<string, string[]>() };
    groups.set(group_id, group);
    group.parts.set(part_id, [...(group.parts.get(part_id) ?? []), word_id]);
  }
  return [...groups].map(([id, { suggested, parts }]) => ({
    id,
    suggested,
    parts: [...parts].map(([partId, wordIds]) => ({ id: partId, wordIds })),
  }));
}

/**
 * SQL over a word's rated events `e`: the different days it was answered right. A word is learned once this reaches
 * LEARNED_DATES.
 */
export const RIGHT_DAYS = 'COUNT(DISTINCT CASE WHEN e.correct = 1 THEN e.local_date END)';

/** The pack's words answered right on enough different days. Unrated answers (the placement test) do not count. */
export async function loadLearnedWordIds(db: SqlDatabase, packId: string): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ word_id: string }>(
    `SELECT e.word_id FROM review_events e
       JOIN words w ON w.id = e.word_id
      WHERE w.pack_id = ? AND e.rating IS NOT NULL
      GROUP BY e.word_id
     HAVING ${RIGHT_DAYS} >= ?`,
    [packId, LEARNED_DATES],
  );
  return new Set(rows.map((row) => row.word_id));
}

export async function loadKeyState(db: SqlDatabase, packId: string): Promise<KeyState> {
  const rows = await db.getAllAsync<PartUnlockRow>(`SELECT ${COLUMNS} FROM part_unlocks WHERE pack_id = ?`, [packId]);
  return keyState(await loadGroupParts(db, packId), rows.map(unlockFromRow), await loadLearnedWordIds(db, packId));
}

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
