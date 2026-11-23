import { existsSync, readdirSync, readFileSync } from 'node:fs';

import { parsePack } from '@/core/packs';
import type { Pack } from '@/core/packs';
import { importPack } from '@/data/import-pack';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';

// Runs from the repository root (npm test). Every pack in content/packs must be valid and must match its sources.
const PACKS_DIR = 'content/packs';

function packFolders(): string[] {
  return readdirSync(PACKS_DIR).filter((name) => existsSync(`${PACKS_DIR}/${name}/pack.json`));
}

function loadPack(folder: string): Pack {
  return parsePack(JSON.parse(readFileSync(`${PACKS_DIR}/${folder}/pack.json`, 'utf8')));
}

describe('content packs', () => {
  it('has at least one pack', () => {
    expect(packFolders().length).toBeGreaterThan(0);
  });

  it.each(packFolders())('%s passes the pack validator, including sources and licenses', (folder) => {
    expect(() => loadPack(folder)).not.toThrow();
  });

  it('keeps word ids unique across all packs, because words.id is the table key', () => {
    const ids = packFolders().flatMap((folder) => loadPack(folder).words.map((w) => w.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(packFolders())('%s installs into an empty database, and installing it again changes nothing', async (folder) => {
    const pack = loadPack(folder);
    const db = createTestDatabase();
    await migrate(db);
    await expect(importPack(db, pack, new Date('2026-02-01T09:00:00.000Z'))).resolves.toBe('imported');
    await expect(importPack(db, pack, new Date('2026-02-02T09:00:00.000Z'))).resolves.toBe('already-installed');
    const count = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM words WHERE deleted_at IS NULL', []);
    expect(count?.n).toBe(pack.words.length);
  });

  it('names each folder after its language pair', () => {
    for (const folder of packFolders()) {
      const pack = loadPack(folder);
      expect(folder).toBe(`${pack.targetLanguage}-${pack.learnerLanguage}`);
    }
  });
});

describe('en-es pack', () => {
  const pack = loadPack('en-es');

  function ngslRanks(): Map<string, number> {
    const [, ...rows] = readFileSync('content/ngsl/NGSL_12_stats.csv', 'utf8').trim().split(/\r?\n/);
    const ranks = new Map<string, number>();
    for (const row of rows) {
      const lemma = row.split(',')[0].trim();
      if (!ranks.has(lemma)) ranks.set(lemma, ranks.size + 1);
    }
    return ranks;
  }

  function glosses(): Map<string, string[]> {
    const entries = readFileSync('content/packs/en-es/glosses.txt', 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.trim() !== '' && !line.startsWith('#'))
      .map((line): [string, string[]] => {
        const [lemma, meanings] = line.split(' | ');
        return [lemma.trim(), meanings.split(' ; ').map((m) => m.trim())];
      });
    return new Map(entries);
  }

  it('is a first pack of a few hundred words', () => {
    expect(pack.words.length).toBeGreaterThanOrEqual(300);
    expect(pack.words.length).toBeLessThanOrEqual(500);
  });

  it('only contains words from the NGSL list, whose license it records', () => {
    const ranks = ngslRanks();
    expect(pack.words.filter((w) => !ranks.has(w.term))).toEqual([]);
    expect(pack.sources.find((s) => s.kind === 'word-list')?.license).toBe('CC BY-SA 4.0');
  });

  it('is in NGSL frequency order', () => {
    const ranks = ngslRanks();
    const order = pack.words.map((w) => ranks.get(w.term) ?? 0);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  it('matches glosses.txt, so run `npm run build:pack` after editing the glosses', () => {
    const source = glosses();
    expect(pack.words.map((w) => [w.term, [...w.translations]])).toEqual(
      expect.arrayContaining([...source.entries()]),
    );
    expect(pack.words).toHaveLength(source.size);
  });

  it('uses the id pattern <target>-<learner>.<word>', () => {
    for (const word of pack.words) expect(word.id).toBe(`en-es.${word.term}`);
  });
});
