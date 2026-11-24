import type { Pack } from '@/core/packs';

import type { SqlDatabase } from './sql-database';

export type ImportResult = 'imported' | 'already-installed';

/** One row per language pair, so the id follows from the pair and re-importing is an upsert. */
function packRowId(pack: Pick<Pack, 'targetLanguage' | 'learnerLanguage'>): string {
  return `${pack.targetLanguage}:${pack.learnerLanguage}`;
}

/**
 * Installs a validated pack, or a newer version of one already installed, in a single transaction: either every
 * word lands or none does. Word ids are stable across versions, so cards and review events stay valid. A word
 * dropped from a newer version is soft-deleted (`deleted_at`), never removed. An older or equal version is ignored.
 * A word id that already belongs to a different pack is refused, because ids are unique across packs.
 */
export async function importPack(db: SqlDatabase, pack: Pack, now: Date): Promise<ImportResult> {
  const packId = packRowId(pack);
  const importedAt = now.toISOString();
  let result: ImportResult = 'already-installed';

  await db.withTransactionAsync(async () => {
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
      `INSERT INTO word_packs (id, target_language, learner_language, version, title, sources, imported_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         version = excluded.version, title = excluded.title, sources = excluded.sources,
         imported_at = excluded.imported_at, deleted_at = NULL`,
      [packId, pack.targetLanguage, pack.learnerLanguage, pack.version, pack.title, JSON.stringify(pack.sources), importedAt],
    );

    for (const word of pack.words) {
      await db.runAsync(
        `INSERT INTO words (id, pack_id, term, translations, hint, example, example_translation, audio_uri,
           example_audio_uri, image_uri)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET
           term = excluded.term, translations = excluded.translations, hint = excluded.hint, example = excluded.example,
           example_translation = excluded.example_translation, audio_uri = excluded.audio_uri,
           example_audio_uri = excluded.example_audio_uri, image_uri = excluded.image_uri, deleted_at = NULL`,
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
        ],
      );
    }

    const kept = new Set(pack.words.map((word) => word.id));
    const live = await db.getAllAsync<{ id: string }>('SELECT id FROM words WHERE pack_id = ? AND deleted_at IS NULL', [packId]);
    for (const { id } of live) {
      if (!kept.has(id)) await db.runAsync('UPDATE words SET deleted_at = ? WHERE id = ?', [importedAt, id]);
    }
    result = 'imported';
  });

  return result;
}
