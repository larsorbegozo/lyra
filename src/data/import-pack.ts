import type { Pack } from '@/core/packs';

import type { SqlDatabase } from './sql-database';
import { withWriteTransaction } from './write-transaction';

export type ImportResult = 'imported' | 'already-installed';

/** One row per language pair, so the id follows from the pair and re-importing is an upsert. */
function packRowId(pack: Pick<Pack, 'targetLanguage' | 'learnerLanguage'>): string {
  return `${pack.targetLanguage}:${pack.learnerLanguage}`;
}

/** A chapter's row id: its own id in the pack, made unique across packs by the pack's id. */
export const chapterRowId = (packId: string, chapterId: string): string => `${packId}/${chapterId}`;
/** Group and part ids are made unique across packs the same way. */
export const groupRowId = (packId: string, groupId: string): string => `${packId}/${groupId}`;
/** The group's own id in its pack, from its row id (a pack's id is two language codes, so it holds no slash). */
export const groupIdInPack = (rowId: string): string => rowId.slice(rowId.indexOf('/') + 1);
export const partRowId = (packId: string, partId: string): string => `${packId}/${partId}`;

interface Placement {
  chapterId: string;
  /** The word's index in the pack's whole teaching order. */
  position: number;
}

/** Soft-deletes the rows of a pack that a newer version no longer lists, so nothing is ever removed for good. */
async function softDeleteMissing(
  db: SqlDatabase,
  table: 'words' | 'chapters' | 'word_groups' | 'word_parts',
  packId: string,
  kept: ReadonlySet<string>,
  deletedAt: string,
): Promise<void> {
  const live = await db.getAllAsync<{ id: string }>(`SELECT id FROM ${table} WHERE pack_id = ? AND deleted_at IS NULL`, [packId]);
  for (const { id } of live) {
    if (!kept.has(id)) await db.runAsync(`UPDATE ${table} SET deleted_at = ? WHERE id = ?`, [deletedAt, id]);
  }
}

/**
 * Stores the pack's chapters (before its words, which refer to them) and returns where each word is taught: the words go
 * chapter by chapter, so a word's place is its index in the chapters' flattened word ids.
 */
async function installChapters(db: SqlDatabase, packId: string, pack: Pack, importedAt: string): Promise<Map<string, Placement>> {
  const placement = new Map<string, Placement>();
  for (const [index, chapter] of pack.chapters.entries()) {
    const chapterId = chapterRowId(packId, chapter.id);
    await db.runAsync(
      `INSERT INTO chapters (id, pack_id, title, position) VALUES (?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET title = excluded.title, position = excluded.position, deleted_at = NULL`,
      [chapterId, packId, chapter.title, index],
    );
    for (const wordId of chapter.wordIds) placement.set(wordId, { chapterId, position: placement.size });
  }
  const kept = new Set(pack.chapters.map((chapter) => chapterRowId(packId, chapter.id)));
  await softDeleteMissing(db, 'chapters', packId, kept, importedAt);
  return placement;
}

/** Stores the pack's groups and their parts (before its words) and returns the part of each word. */
async function installGroups(db: SqlDatabase, packId: string, pack: Pack, importedAt: string): Promise<Map<string, string>> {
  const partOf = new Map<string, string>();
  const keptGroups = new Set<string>();
  const keptParts = new Set<string>();
  const suggested = new Set(pack.starterGroupIds);
  for (const [index, group] of pack.groups.entries()) {
    const groupId = groupRowId(packId, group.id);
    keptGroups.add(groupId);
    await db.runAsync(
      `INSERT INTO word_groups (id, pack_id, title, subtitle, position, suggested, color, icon)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET title = excluded.title, subtitle = excluded.subtitle, position = excluded.position,
         suggested = excluded.suggested, color = excluded.color, icon = excluded.icon, deleted_at = NULL`,
      [groupId, packId, group.title, group.subtitle, index, suggested.has(group.id) ? 1 : 0, group.color ?? null, group.icon ?? null],
    );
    for (const [position, part] of group.parts.entries()) {
      const partId = partRowId(packId, part.id);
      keptParts.add(partId);
      await db.runAsync(
        `INSERT INTO word_parts (id, group_id, pack_id, position) VALUES (?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET group_id = excluded.group_id, position = excluded.position, deleted_at = NULL`,
        [partId, groupId, packId, position],
      );
      for (const wordId of part.wordIds) partOf.set(wordId, partId);
    }
  }
  await softDeleteMissing(db, 'word_parts', packId, keptParts, importedAt);
  await softDeleteMissing(db, 'word_groups', packId, keptGroups, importedAt);
  return partOf;
}

/**
 * Installs a validated pack, or a newer version of one already installed, in a single transaction: either every
 * word lands or none does. Word ids are stable across versions, so cards and review events stay valid. A word
 * dropped from a newer version is soft-deleted (`deleted_at`), never removed. An older or equal version is ignored.
 * A word id that already belongs to a different pack is refused, because ids are unique across packs.
 * Each word is stored with its chapter and its place in the pack's teaching order, and a newer version may move it.
 */
export async function importPack(db: SqlDatabase, pack: Pack, now: Date): Promise<ImportResult> {
  const packId = packRowId(pack);
  const importedAt = now.toISOString();
  let result: ImportResult = 'already-installed';

  await withWriteTransaction(db, async () => {
    const installed = await db.getFirstAsync<{ version: number; deleted_at: string | null }>(
      'SELECT version, deleted_at FROM word_packs WHERE id = ?',
      [packId],
    );
    if (installed && installed.deleted_at === null && installed.version >= pack.version) return;

    const foreign = await db.getAllAsync<{ id: string }>('SELECT id FROM words WHERE pack_id != ?', [packId]);
    const taken = new Set(foreign.map((row) => row.id));
    const clash = pack.words.find((word) => taken.has(word.id));
    if (clash) throw new Error(`Word id "${clash.id}" already belongs to another pack.`);

    await db.runAsync(
      `INSERT INTO word_packs (id, target_language, learner_language, version, title, flag, sources, imported_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         version = excluded.version, title = excluded.title, flag = excluded.flag, sources = excluded.sources,
         imported_at = excluded.imported_at, deleted_at = NULL`,
      [
        packId,
        pack.targetLanguage,
        pack.learnerLanguage,
        pack.version,
        pack.title,
        pack.flag ?? null,
        JSON.stringify(pack.sources),
        importedAt,
      ],
    );

    const placement = await installChapters(db, packId, pack, importedAt);
    const partOf = await installGroups(db, packId, pack, importedAt);

    for (const word of pack.words) {
      const place = placement.get(word.id);
      if (!place) throw new Error(`Word "${word.id}" is in no chapter.`);
      await db.runAsync(
        `INSERT INTO words (id, pack_id, term, translations, hint, example, example_translation, audio_uri,
           example_audio_uri, image_uri, chapter_id, position, sounds_like, part_id, part_of_speech,
           citation_form, example_slow_audio_uri, definition, example_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET
           term = excluded.term, translations = excluded.translations, hint = excluded.hint, example = excluded.example,
           example_translation = excluded.example_translation, audio_uri = excluded.audio_uri,
           example_audio_uri = excluded.example_audio_uri, image_uri = excluded.image_uri,
           chapter_id = excluded.chapter_id, position = excluded.position, sounds_like = excluded.sounds_like,
           part_id = excluded.part_id, part_of_speech = excluded.part_of_speech,
           citation_form = excluded.citation_form,
           example_slow_audio_uri = excluded.example_slow_audio_uri, definition = excluded.definition,
           example_order = excluded.example_order,
           deleted_at = NULL`,
        [
          word.id,
          packId,
          word.term,
          JSON.stringify(word.translations),
          word.hint ?? null,
          word.example ?? null,
          word.exampleTranslation ?? null,
          word.audio ?? null,
          word.exampleAudio ?? null,
          word.image ?? null,
          place.chapterId,
          place.position,
          word.soundsLike ? JSON.stringify(word.soundsLike) : null,
          partOf.get(word.id) ?? null,
          word.partOfSpeech ?? null,
          word.citationForm ?? null,
          word.exampleSlowAudio ?? null,
          word.definition ?? null,
          word.exampleOrder ?? null,
        ],
      );
    }

    await softDeleteMissing(db, 'words', packId, new Set(pack.words.map((word) => word.id)), importedAt);
    result = 'imported';
  });

  return result;
}
