// Deciding where teaching starts: reading what the test needs from the installed pack and recording each decision
// (docs/ARCHITECTURE.md, Placement test). There is no language-pair setting yet, so it works on the first pack; with a
// second pair it takes the pack being studied (docs/ARCHITECTURE.md, Local settings).

import type { PlacementChapter, PlacementSource } from '@/core/placement';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { loadPlacement, savePlacement } from '@/data/placement-repository';
import { loadWordPackInfo } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords, listChapters } from '@/data/word-repository';
import type { StoredChapter, StoredWord } from '@/data/word-repository';

export interface PlacementPack {
  packId: string;
  /** Every word of the pack, in teaching order; the test offers their translations as distractors. */
  words: StoredWord[];
  /** The pack's chapters in teaching order, each with its title. */
  chapters: (PlacementChapter & Pick<StoredChapter, 'title'>)[];
}

async function findPlacementPack(db: SqlDatabase): Promise<PlacementPack | null> {
  const [allWords, allChapters] = await Promise.all([listAllWords(db), listChapters(db)]);
  const packId = allWords[0]?.packId;
  const words = allWords.filter((word) => word.packId === packId);
  const chapters = allChapters.flatMap(({ id, title }) => {
    const wordIds = words.filter((word) => word.chapterId === id).map((word) => word.id);
    return wordIds.length === 0 ? [] : [{ id, title, wordIds }];
  });
  return packId === undefined || chapters.length === 0 ? null : { packId, words, chapters };
}

export async function loadPlacementPack(db: SqlDatabase): Promise<PlacementPack> {
  const pack = await findPlacementPack(db);
  if (pack === null) throw new Error('There is no pack with chapters to place into.');
  return pack;
}

/** Records that teaching in this pack now starts at `startChapterId`. */
export async function recordPlacement(
  db: SqlDatabase,
  pack: PlacementPack,
  startChapterId: string,
  source: PlacementSource,
  now: Date,
): Promise<void> {
  const [id, deviceId, info] = await Promise.all([
    newId(db, now),
    getDeviceId(db, now),
    loadWordPackInfo(db, pack.words[0].id),
  ]);
  await savePlacement(db, {
    id,
    packId: pack.packId,
    packVersion: info.packVersion,
    startChapterId,
    source,
    decidedAt: now.toISOString(),
    localDate: localDateOf(now),
    deviceId,
  });
}

export interface StartPoint {
  chapterId: string;
  /** The start chapter's place in the teaching order, from 0. */
  index: number;
  chapters: number;
  title: string;
}

/** Where teaching starts now: the latest placement's chapter, or the first one. Null with no pack to place into. */
export async function loadStartPoint(db: SqlDatabase): Promise<StartPoint | null> {
  const pack = await findPlacementPack(db);
  if (pack === null) return null;
  const placement = await loadPlacement(db, pack.packId);
  const index = Math.max(0, pack.chapters.findIndex((chapter) => chapter.id === placement?.startChapterId));
  const { id: chapterId, title } = pack.chapters[index];
  return { chapterId, index, chapters: pack.chapters.length, title };
}

/**
 * The learner starts from zero. Without an earlier placement that already is where teaching starts, so nothing is
 * recorded; otherwise a new record moves the start back to the first chapter.
 */
export async function startFromZero(db: SqlDatabase, now: Date): Promise<void> {
  const pack = await loadPlacementPack(db);
  if ((await loadPlacement(db, pack.packId)) === null) return;
  await recordPlacement(db, pack, pack.chapters[0].id, 'from-zero', now);
}
