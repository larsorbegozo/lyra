import { EXAMPLE_ORDERS, PARTS_OF_SPEECH } from '@/core/packs/types';
import type { ExampleOrder, PartOfSpeech } from '@/core/packs/types';
import { parseSources } from '@/core/packs';
import type { PackSource } from '@/core/packs';

import type { SqlDatabase } from './sql-database';

export interface StoredWord {
  id: string;
  term: string;
  translations: readonly string[];
  /** What kind of word it is, or null in a pack that does not say. */
  partOfSpeech: PartOfSpeech | null;
  /** How the word is named on its own ("to eat"), or null when that is the term. */
  citationForm: string | null;
  hint: string | null;
  /** What the word means, in the learner's language, or null when the pack gives none. */
  definition: string | null;
  example: string | null;
  exampleTranslation: string | null;
  /** How many right orders a person found for the example's words, or null when nobody has checked. */
  exampleOrder: ExampleOrder | null;
  /** Recording of the term, relative to the word's pack, or null when the pack has none. */
  audio: string | null;
  /** Recording of the example sentence, relative to the word's pack, or null. */
  exampleAudio: string | null;
  /** The example said slowly, or null. */
  exampleSlowAudio: string | null;
  /** Terms of the target language that sound the same as this one. Usually none. */
  soundsLike: readonly string[];
  /** The pack the word belongs to: `<target language>:<learner's language>`. */
  packId: string;
  /** The chapter that teaches the word (its row id in `chapters`), or null before its pack was installed with chapters. */
  chapterId: string | null;
  /** The picture on a card of the learner's own deck (`deck_images`). Pack words have none. */
  imageId?: string | null;
}

/** The language a pack teaches (BCP 47), from its id. */
export const targetLanguageOf = (packId: string): string => packId.split(':')[0] ?? packId;

interface WordRow {
  id: string;
  term: string;
  translations: string;
  part_of_speech: string | null;
  citation_form: string | null;
  hint: string | null;
  definition: string | null;
  example: string | null;
  example_translation: string | null;
  example_order: string | null;
  audio_uri: string | null;
  example_audio_uri: string | null;
  example_slow_audio_uri: string | null;
  sounds_like: string | null;
  pack_id: string;
  chapter_id: string | null;
}

function parseTextList(raw: string, wordId: string, what: string): readonly string[] {
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value) || !value.every((item): item is string => typeof item === 'string')) {
    throw new Error(`Word "${wordId}" has ${what} that are not a list of strings.`);
  }
  return value;
}

/** The language each installed pack teaches (BCP 47), without repeats. */
export async function listTargetLanguages(db: SqlDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ target_language: string }>(
    'SELECT DISTINCT target_language FROM word_packs WHERE deleted_at IS NULL ORDER BY target_language',
    [],
  );
  return rows.map((row) => row.target_language);
}

export interface PackCredits {
  packId: string;
  /** BCP 47 code of the language the pack teaches. */
  targetLanguage: string;
  /** Where the pack's content came from, as its metadata records it. */
  sources: readonly PackSource[];
}

/** The sources of every installed pack, for the credits screen. */
export async function listPackCredits(db: SqlDatabase): Promise<PackCredits[]> {
  const rows = await db.getAllAsync<{ id: string; target_language: string; sources: string }>(
    'SELECT id, target_language, sources FROM word_packs WHERE deleted_at IS NULL ORDER BY id',
    [],
  );
  return rows.map((row) => ({
    packId: row.id,
    targetLanguage: row.target_language,
    sources: parseSources(JSON.parse(row.sources)),
  }));
}

/** How many words the learner can study (words dropped from a newer pack version are not counted). */
export async function countWords(db: SqlDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM words WHERE deleted_at IS NULL', []);
  return row?.n ?? 0;
}

const WORD_COLUMNS =
  'id, term, translations, hint, example, example_translation, audio_uri, example_audio_uri, sounds_like, pack_id, chapter_id, part_of_speech, citation_form, example_slow_audio_uri, definition, example_order';

function wordFromRow(row: WordRow): StoredWord {
  return {
    id: row.id,
    term: row.term,
    translations: parseTextList(row.translations, row.id, 'translations'),
    // A kind this version does not know reads as none: it only orders wrong answers.
    partOfSpeech: PARTS_OF_SPEECH.find((kind) => kind === row.part_of_speech) ?? null,
    hint: row.hint,
    definition: row.definition,
    example: row.example,
    exampleTranslation: row.example_translation,
    // An order this version does not know reads as unchecked: the game then leaves the example alone.
    exampleOrder: EXAMPLE_ORDERS.find((order) => order === row.example_order) ?? null,
    audio: row.audio_uri,
    exampleAudio: row.example_audio_uri,
    exampleSlowAudio: row.example_slow_audio_uri,
    soundsLike: row.sounds_like === null ? [] : parseTextList(row.sounds_like, row.id, 'sound-alikes'),
    citationForm: row.citation_form,
    packId: row.pack_id,
    chapterId: row.chapter_id,
  };
}

/** The first `limit` words in the order their pack teaches them. */
export async function listWords(db: SqlDatabase, limit: number): Promise<StoredWord[]> {
  const rows = await db.getAllAsync<WordRow>(
    `SELECT ${WORD_COLUMNS} FROM words WHERE deleted_at IS NULL ORDER BY pack_id, position LIMIT ?`,
    [limit],
  );
  return rows.map(wordFromRow);
}

/** Every word the learner can study, in the order its pack teaches them. */
export async function listAllWords(db: SqlDatabase): Promise<StoredWord[]> {
  const rows = await db.getAllAsync<WordRow>(
    `SELECT ${WORD_COLUMNS} FROM words WHERE deleted_at IS NULL ORDER BY pack_id, position`,
    [],
  );
  return rows.map(wordFromRow);
}

/** A topic's words as one group (docs/ARCHITECTURE.md, Word groups and keys). */
export interface WordGroup {
  /** `<pack id>/<the pack's own group id>`, unique across packs. */
  id: string;
  /** In the learner's language. */
  title: string;
}

/** The group with this id and the installed version of its pack, or null when there is no such group. */
export async function getWordGroup(
  db: SqlDatabase,
  id: string,
): Promise<(WordGroup & { packId: string; packVersion: number }) | null> {
  const row = await db.getFirstAsync<{ id: string; title: string; pack_id: string; version: number }>(
    `SELECT g.id, g.title, g.pack_id, p.version FROM word_groups g JOIN word_packs p ON p.id = g.pack_id
      WHERE g.id = ? AND g.deleted_at IS NULL AND p.deleted_at IS NULL`,
    [id],
  );
  return row === null ? null : { id: row.id, title: row.title, packId: row.pack_id, packVersion: row.version };
}

/** Every installed pack, its version and the language it teaches (BCP 47), in pack order. */
export async function listPackLanguages(
  db: SqlDatabase,
): Promise<{ packId: string; packVersion: number; targetLanguage: string }[]> {
  const rows = await db.getAllAsync<{ id: string; version: number; target_language: string }>(
    'SELECT id, version, target_language FROM word_packs WHERE deleted_at IS NULL ORDER BY id',
    [],
  );
  return rows.map((row) => ({ packId: row.id, packVersion: row.version, targetLanguage: row.target_language }));
}

/** An installed pack as the language menu shows it (design/DESIGN.md §14, Language menu). */
export interface StudiedLanguage {
  packId: string;
  /** BCP 47 codes of the language taught and of the one its translations are in. */
  targetLanguage: string;
  learnerLanguage: string;
  /** The key of the flag the pack names, or null when it names none. */
  flag: string | null;
  /** Its words the learner has started (a word with a card): the pack's lit stars. */
  startedWords: number;
}

/** Every installed pack with its flag and its lit stars, in pack order: the first is the one being studied. */
export async function listStudiedLanguages(db: SqlDatabase): Promise<StudiedLanguage[]> {
  const rows = await db.getAllAsync<{
    id: string;
    target_language: string;
    learner_language: string;
    flag: string | null;
    started: number;
  }>(
    `SELECT p.id, p.target_language, p.learner_language, p.flag,
       (SELECT COUNT(*) FROM cards c JOIN words w ON w.id = c.word_id
        WHERE w.pack_id = p.id AND w.deleted_at IS NULL) AS started
     FROM word_packs p WHERE p.deleted_at IS NULL ORDER BY p.id`,
    [],
  );
  return rows.map((row) => ({
    packId: row.id,
    targetLanguage: row.target_language,
    learnerLanguage: row.learner_language,
    flag: row.flag,
    startedWords: row.started,
  }));
}

/** The words with these ids, keyed by id. A word dropped from its pack is still returned: its events stay valid. */
export async function getWords(db: SqlDatabase, ids: readonly string[]): Promise<Map<string, StoredWord>> {
  if (ids.length === 0) return new Map();
  const rows = await db.getAllAsync<WordRow>(
    `SELECT ${WORD_COLUMNS} FROM words WHERE id IN (${ids.map(() => '?').join(', ')})`,
    [...ids],
  );
  return new Map(rows.map((row) => [row.id, wordFromRow(row)]));
}
