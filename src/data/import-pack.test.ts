import { parsePack } from '@/core/packs';
import type { Pack } from '@/core/packs';

import { importPack } from './import-pack';
import { migrate } from './migrate';
import type { SqlDatabase } from './sql-database';
import { createTestDatabase } from './test-database';
import { listWords } from './word-repository';

const NOW = new Date('2026-02-01T09:00:00.000Z');
const LATER = new Date('2026-03-01T09:00:00.000Z');

const STARTER_WORDS = [
  { id: 'w-cat', term: 'cat', translations: ['gato'], example: 'The cat sleeps.', exampleTranslation: 'El gato duerme.' },
  { id: 'w-dog', term: 'dog', translations: ['perro', 'can'] },
];

/** A starter pack. Unless a test gives its own chapters, one chapter holds every word, in the order given. */
function pack(overrides: Record<string, unknown> = {}): Pack {
  const words = (overrides.words ?? STARTER_WORDS) as { id: string }[];
  return parsePack({
    formatVersion: 3,
    targetLanguage: 'en',
    learnerLanguage: 'es',
    version: 1,
    title: 'Starter',
    sources: [
      { kind: 'word-list', description: 'List', license: 'CC0-1.0' },
      { kind: 'translation', description: 'Translations', license: 'CC0-1.0' },
      { kind: 'example', description: 'Examples', license: 'CC0-1.0' },
    ],
    words: STARTER_WORDS,
    chapters: [{ id: 'all', title: 'Todo', wordIds: words.map((word) => word.id) }],
    groups: [{ id: 'all', title: 'Todo', subtitle: 'De todo', parts: [{ id: 'all.1', wordIds: words.map((word) => word.id) }] }],
    starterGroupIds: ['all'],
    ...overrides,
  });
}

async function freshDatabase(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

interface WordRow {
  id: string;
  term: string;
  translations: string;
  deleted_at: string | null;
}

function words(db: SqlDatabase): Promise<WordRow[]> {
  return db.getAllAsync<WordRow>('SELECT id, term, translations, deleted_at FROM words ORDER BY id', []);
}

describe('importPack', () => {
  it('installs the pack, its words and its sources', async () => {
    const db = await freshDatabase();
    await expect(importPack(db, pack(), NOW)).resolves.toBe('imported');

    expect(await words(db)).toEqual([
      { id: 'w-cat', term: 'cat', translations: '["gato"]', deleted_at: null },
      { id: 'w-dog', term: 'dog', translations: '["perro","can"]', deleted_at: null },
    ]);
    const row = await db.getFirstAsync<{ id: string; version: number; sources: string; imported_at: string }>(
      'SELECT id, version, sources, imported_at FROM word_packs',
      [],
    );
    expect(row).toMatchObject({ id: 'en:es', version: 1, imported_at: NOW.toISOString() });
    expect(JSON.parse(row?.sources ?? '[]')).toHaveLength(3);
  });

  it('stores the chapters and each word\'s chapter and place in the teaching order', async () => {
    const db = await freshDatabase();
    const chaptered = pack({
      chapters: [
        { id: 'pets.2', title: 'Mascotas 2', wordIds: ['w-dog'] },
        { id: 'pets.1', title: 'Mascotas 1', wordIds: ['w-cat'] },
      ],
    });
    await importPack(db, chaptered, NOW);
    expect(
      await db.getAllAsync('SELECT id, pack_id, title, position, deleted_at FROM chapters ORDER BY position', []),
    ).toEqual([
      { id: 'en:es/pets.2', pack_id: 'en:es', title: 'Mascotas 2', position: 0, deleted_at: null },
      { id: 'en:es/pets.1', pack_id: 'en:es', title: 'Mascotas 1', position: 1, deleted_at: null },
    ]);
    expect(await db.getAllAsync('SELECT id, chapter_id, position FROM words ORDER BY position', [])).toEqual([
      { id: 'w-dog', chapter_id: 'en:es/pets.2', position: 0 },
      { id: 'w-cat', chapter_id: 'en:es/pets.1', position: 1 },
    ]);
  });

  it('moves words between chapters on a newer version, and soft-deletes a chapter it drops', async () => {
    const db = await freshDatabase();
    await importPack(
      db,
      pack({
        chapters: [
          { id: 'a', title: 'A', wordIds: ['w-cat'] },
          { id: 'b', title: 'B', wordIds: ['w-dog'] },
        ],
      }),
      NOW,
    );
    await importPack(
      db,
      pack({ version: 2, chapters: [{ id: 'a', title: 'A, retitled', wordIds: ['w-dog', 'w-cat'] }] }),
      LATER,
    );
    expect(await db.getAllAsync('SELECT id, title, deleted_at FROM chapters ORDER BY id', [])).toEqual([
      { id: 'en:es/a', title: 'A, retitled', deleted_at: null },
      { id: 'en:es/b', title: 'B', deleted_at: LATER.toISOString() },
    ]);
    expect(await db.getAllAsync('SELECT id, chapter_id, position FROM words ORDER BY position', [])).toEqual([
      { id: 'w-dog', chapter_id: 'en:es/a', position: 0 },
      { id: 'w-cat', chapter_id: 'en:es/a', position: 1 },
    ]);
  });

  it('ignores the same or an older version', async () => {
    const db = await freshDatabase();
    await importPack(db, pack({ version: 2 }), NOW);
    await expect(importPack(db, pack({ version: 2 }), LATER)).resolves.toBe('already-installed');
    await expect(importPack(db, pack({ version: 1 }), LATER)).resolves.toBe('already-installed');
    const row = await db.getFirstAsync<{ version: number; imported_at: string }>(
      'SELECT version, imported_at FROM word_packs',
      [],
    );
    expect(row).toEqual({ version: 2, imported_at: NOW.toISOString() });
  });

  it('updates a word in place on a newer version, keeping its id', async () => {
    const db = await freshDatabase();
    await importPack(db, pack(), NOW);
    const v2 = pack({
      version: 2,
      words: [
        { id: 'w-cat', term: 'cat', translations: ['gato', 'gata'] },
        { id: 'w-dog', term: 'dog', translations: ['perro'] },
      ],
    });
    await expect(importPack(db, v2, LATER)).resolves.toBe('imported');
    expect(await words(db)).toEqual([
      { id: 'w-cat', term: 'cat', translations: '["gato","gata"]', deleted_at: null },
      { id: 'w-dog', term: 'dog', translations: '["perro"]', deleted_at: null },
    ]);
  });

  it('soft-deletes a word dropped from a newer version, and brings it back if it returns', async () => {
    const db = await freshDatabase();
    await importPack(db, pack(), NOW);
    const dropped = pack({ version: 2, words: [{ id: 'w-cat', term: 'cat', translations: ['gato'] }] });
    await importPack(db, dropped, LATER);
    expect((await words(db)).find((w) => w.id === 'w-dog')?.deleted_at).toBe(LATER.toISOString());

    await importPack(db, pack({ version: 3 }), LATER);
    expect((await words(db)).find((w) => w.id === 'w-dog')?.deleted_at).toBeNull();
  });

  it('keeps review events valid across versions', async () => {
    const db = await freshDatabase();
    await importPack(db, pack(), NOW);
    await db.runAsync(
      `INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
         answered_at, local_date, device_id, target_language, learner_language, pack_version)
       VALUES ('e1', 'w-dog', 'g', 'good', 1, 0, 900, '2026-02-02T10:00:00.000Z', '2026-02-02', 'd', 'en', 'es', 1)`,
      [],
    );
    const dropped = pack({ version: 2, words: [{ id: 'w-cat', term: 'cat', translations: ['gato'] }] });
    await expect(importPack(db, dropped, LATER)).resolves.toBe('imported');
    const events = await db.getAllAsync<{ id: string }>('SELECT id FROM review_events', []);
    expect(events).toEqual([{ id: 'e1' }]);
  });

  it('stores a hint, updates it on a newer version, and clears it when dropped', async () => {
    const db = await freshDatabase();
    const hinted = pack({
      words: [
        { id: 'w-right', term: 'right', translations: ['derecho'], hint: 'lo contrario de izquierdo' },
        { id: 'w-right-ok', term: 'right', translations: ['correcto'], hint: 'lo contrario de equivocado' },
      ],
    });
    await importPack(db, hinted, NOW);
    const hints = () =>
      db.getAllAsync<{ id: string; hint: string | null }>('SELECT id, hint FROM words ORDER BY id', []);
    expect(await hints()).toEqual([
      { id: 'w-right', hint: 'lo contrario de izquierdo' },
      { id: 'w-right-ok', hint: 'lo contrario de equivocado' },
    ]);

    const v2 = pack({
      version: 2,
      words: [
        { id: 'w-right', term: 'right', translations: ['derecho'], hint: 'la mano derecha' },
        { id: 'w-right-ok', term: 'right', translations: ['correcto'], hint: 'sin errores' },
      ],
    });
    await importPack(db, v2, LATER);
    expect((await hints()).map((r) => r.hint)).toEqual(['la mano derecha', 'sin errores']);

    const v3 = pack({
      version: 3,
      words: [
        { id: 'w-right', term: 'right', translations: ['derecho'] },
        { id: 'w-right-ok', term: 'correct', translations: ['correcto'] },
      ],
    });
    await importPack(db, v3, LATER);
    expect((await hints()).map((r) => r.hint)).toEqual([null, null]);
  });

  it('stores the checked order of an example, and changes it with a newer version', async () => {
    const db = await freshDatabase();
    const withOrder = (version: number, exampleOrder: string) =>
      pack({ version, words: [{ ...STARTER_WORDS[0], exampleOrder }, STARTER_WORDS[1]] });
    const orders = async () => (await listWords(db, 10)).map((word) => [word.id, word.exampleOrder]);

    await importPack(db, withOrder(1, 'one'), NOW);
    expect(await orders()).toEqual([
      ['w-cat', 'one'],
      ['w-dog', null],
    ]);
    await importPack(db, withOrder(2, 'free'), LATER);
    expect((await orders())[0]).toEqual(['w-cat', 'free']);
  });

  it('adds recordings to words already installed when a newer version brings them, and keeps the word ids', async () => {
    const db = await freshDatabase();
    await importPack(db, pack(), NOW);
    const recordings = () =>
      db.getAllAsync<{ id: string; audio_uri: string | null; example_audio_uri: string | null }>(
        'SELECT id, audio_uri, example_audio_uri FROM words ORDER BY id',
        [],
      );
    expect(await recordings()).toEqual([
      { id: 'w-cat', audio_uri: null, example_audio_uri: null },
      { id: 'w-dog', audio_uri: null, example_audio_uri: null },
    ]);

    const spoken = pack({
      version: 2,
      sources: [
        { kind: 'word-list', description: 'List', license: 'CC0-1.0' },
        { kind: 'translation', description: 'Translations', license: 'CC0-1.0' },
        { kind: 'example', description: 'Examples', license: 'CC0-1.0' },
        { kind: 'audio', description: 'Synthesized voice', license: 'CC0-1.0' },
      ],
      words: [
        {
          id: 'w-cat',
          term: 'cat',
          translations: ['gato'],
          example: 'The cat sleeps.',
          exampleTranslation: 'El gato duerme.',
          audio: 'audio/cat.word.m4a',
          exampleAudio: 'audio/cat.sentence.m4a',
        },
        { id: 'w-dog', term: 'dog', translations: ['perro', 'can'], audio: 'audio/dog.word.m4a' },
      ],
    });
    await expect(importPack(db, spoken, LATER)).resolves.toBe('imported');
    expect(await recordings()).toEqual([
      { id: 'w-cat', audio_uri: 'audio/cat.word.m4a', example_audio_uri: 'audio/cat.sentence.m4a' },
      { id: 'w-dog', audio_uri: 'audio/dog.word.m4a', example_audio_uri: null },
    ]);
  });

  it('installs packs for other language pairs alongside', async () => {
    const db = await freshDatabase();
    await importPack(db, pack(), NOW);
    const german = pack({
      targetLanguage: 'de',
      words: [{ id: 'de-hund', term: 'Hund', translations: ['perro'] }],
    });
    await expect(importPack(db, german, NOW)).resolves.toBe('imported');
    const packs = await db.getAllAsync<{ id: string }>('SELECT id FROM word_packs ORDER BY id', []);
    expect(packs).toEqual([{ id: 'de:es' }, { id: 'en:es' }]);
  });

  it('stores the flag the pack names, and changes it with a newer version', async () => {
    const db = await freshDatabase();
    const flag = async () => (await db.getFirstAsync<{ flag: string | null }>('SELECT flag FROM word_packs', []))?.flag;
    await importPack(db, pack(), NOW);
    expect(await flag()).toBeNull();
    await importPack(db, pack({ version: 2, flag: 'us' }), LATER);
    expect(await flag()).toBe('us');
  });

  it('refuses a word id that belongs to another pack, and changes nothing', async () => {
    const db = await freshDatabase();
    await importPack(db, pack(), NOW);
    const clashing = pack({
      targetLanguage: 'en',
      learnerLanguage: 'pt',
      words: [{ id: 'w-cat', term: 'cat', translations: ['gato'] }],
    });
    await expect(importPack(db, clashing, NOW)).rejects.toThrow(/already belongs to another pack/);
    const packs = await db.getAllAsync<{ id: string }>('SELECT id FROM word_packs', []);
    expect(packs).toEqual([{ id: 'en:es' }]);
  });

  it('rolls everything back if a write fails part way', async () => {
    const db = await freshDatabase();
    const real = db.runAsync.bind(db);
    let inserted = 0;
    db.runAsync = async (sql, params) => {
      if (sql.includes('INSERT INTO words') && (inserted += 1) === 2) throw new Error('disk full');
      return real(sql, params);
    };
    await expect(importPack(db, pack(), NOW)).rejects.toThrow('disk full');
    expect(await db.getAllAsync('SELECT id FROM word_packs', [])).toEqual([]);
    expect(await db.getAllAsync('SELECT id FROM words', [])).toEqual([]);
  });
});
