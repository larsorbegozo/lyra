// The placement test's view of the installed pack, and recording its result (docs/ARCHITECTURE.md, Placement test).
// There is no language-pair setting yet, so it works on the first pack; with a second pair it takes the pack being
// studied (docs/ARCHITECTURE.md, Local settings).

import { partsInTeachingOrder } from '@/core/keys';
import type { PlacementPart } from '@/core/placement';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { loadPackKeys, savePlacementResult } from '@/data/part-unlock-repository';
import { loadWordPackInfo } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';

export interface PlacementPack {
  packId: string;
  packVersion: number;
  /** Every word of the pack; the test offers their translations as distractors. */
  words: StoredWord[];
  /** The parts of every group in the pack's teaching order. */
  parts: PlacementPart[];
}

export async function loadPlacementPack(db: SqlDatabase): Promise<PlacementPack> {
  const allWords = await listAllWords(db);
  const first = allWords[0];
  if (first === undefined) throw new Error('There is no pack to place into.');
  const { packId } = first;
  const [{ groups }, info] = await Promise.all([loadPackKeys(db, packId), loadWordPackInfo(db, first.id)]);
  const parts = partsInTeachingOrder(groups);
  if (parts.length === 0) throw new Error('There is no pack with word groups to place into.');
  return { packId, packVersion: info.packVersion, words: allWords.filter((word) => word.packId === packId), parts };
}

/**
 * Records the test's result: teaching starts at `startPart`, so every part before it opens. Says how many parts this
 * opened; a part already open stays as it was, and nothing is ever closed.
 */
export async function recordPlacement(db: SqlDatabase, pack: PlacementPack, startPart: number, now: Date): Promise<number> {
  const [id, deviceId] = await Promise.all([newId(db, now), getDeviceId(db, now)]);
  return savePlacementResult(
    db,
    {
      id,
      packId: pack.packId,
      packVersion: pack.packVersion,
      // The column predates word groups: it holds the id of the part teaching starts at.
      startChapterId: pack.parts[startPart]!.id,
      source: 'test',
      decidedAt: now.toISOString(),
      localDate: localDateOf(now),
      deviceId,
    },
    pack.parts.slice(0, startPart).map((part) => part.id),
  );
}
