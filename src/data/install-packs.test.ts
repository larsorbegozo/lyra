import { BUNDLED_PACKS } from './bundled-packs';
import { installPacks } from './install-packs';
import { migrate } from './migrate';
import { createTestDatabase } from './test-database';
import { countWords, listWords } from './word-repository';

const NOW = new Date('2026-02-01T09:00:00.000Z');

async function freshDatabase() {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

describe('bundled packs', () => {
  it('ships at least one pack, each with words', () => {
    expect(BUNDLED_PACKS.length).toBeGreaterThan(0);
    for (const pack of BUNDLED_PACKS) expect(pack.words.length).toBeGreaterThan(0);
  });

  it('installs on a fresh database, and a second start changes nothing', async () => {
    const db = await freshDatabase();
    const total = BUNDLED_PACKS.reduce((sum, pack) => sum + pack.words.length, 0);

    await expect(installPacks(db, BUNDLED_PACKS, NOW)).resolves.toEqual(BUNDLED_PACKS.map(() => 'imported'));
    await expect(countWords(db)).resolves.toBe(total);

    await expect(installPacks(db, BUNDLED_PACKS, NOW)).resolves.toEqual(BUNDLED_PACKS.map(() => 'already-installed'));
    await expect(countWords(db)).resolves.toBe(total);
  });
});

describe('word repository', () => {
  it('lists words in the order the pack teaches them, with translations, hint, example, recordings and chapter', async () => {
    const db = await freshDatabase();
    await installPacks(db, BUNDLED_PACKS, NOW);

    const [first, second] = await listWords(db, 2);
    const [firstChapter] = BUNDLED_PACKS[0]!.chapters;
    const byId = new Map(BUNDLED_PACKS[0]!.words.map((word) => [word.id, word]));
    const expectedFirst = byId.get(firstChapter!.wordIds[0]!);
    const expectedSecond = byId.get(firstChapter!.wordIds[1]!);
    expect(first).toEqual({
      id: expectedFirst!.id,
      term: expectedFirst!.term,
      translations: expectedFirst!.translations,
      partOfSpeech: expectedFirst!.partOfSpeech,
      citationForm: expectedFirst!.citationForm ?? null,
      hint: expectedFirst!.hint ?? null,
      definition: expectedFirst!.definition ?? null,
      example: expectedFirst!.example ?? null,
      exampleTranslation: expectedFirst!.exampleTranslation ?? null,
      exampleOrder: expectedFirst!.exampleOrder ?? null,
      audio: expectedFirst!.audio ?? null,
      exampleAudio: expectedFirst!.exampleAudio ?? null,
      exampleSlowAudio: expectedFirst!.exampleSlowAudio ?? null,
      soundsLike: [],
      packId: 'en:es',
      chapterId: `en:es/${firstChapter!.id}`,
    });
    expect(second?.id).toBe(expectedSecond!.id);
  });

  it('does not count or list a word that was soft-deleted', async () => {
    const db = await freshDatabase();
    await installPacks(db, BUNDLED_PACKS, NOW);
    const [first] = await listWords(db, 1);
    await db.runAsync('UPDATE words SET deleted_at = ? WHERE id = ?', [NOW.toISOString(), first!.id]);

    const total = BUNDLED_PACKS.reduce((sum, pack) => sum + pack.words.length, 0);
    await expect(countWords(db)).resolves.toBe(total - 1);
    expect((await listWords(db, 1))[0]?.id).not.toBe(first!.id);
  });

  it('refuses translations that are not a list of strings', async () => {
    const db = await freshDatabase();
    await installPacks(db, BUNDLED_PACKS, NOW);
    const [first] = await listWords(db, 1);
    await db.runAsync('UPDATE words SET translations = ? WHERE id = ?', ['{"a":1}', first!.id]);

    await expect(listWords(db, 1)).rejects.toThrow('not a list of strings');
  });
});
