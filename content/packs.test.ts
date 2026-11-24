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

  interface GlossLine {
    id: string;
    term: string;
    translations: string[];
    hint?: string;
  }

  /** Reads glosses.txt: `term[#sense] | meaning ; variant | hint`. The id follows from the term and the sense. */
  function glosses(): GlossLine[] {
    return readFileSync('content/packs/en-es/glosses.txt', 'utf8')
      .split(/\r?\n/)
      .filter((line) => line.trim() !== '' && !line.startsWith('#'))
      .map((line) => {
        const [head, meanings, hint] = line.split(' | ').map((part) => part.trim());
        const [term, sense] = head.split('#');
        const id = ['en-es', term, sense].filter(Boolean).join('.');
        return { id, term, translations: meanings.split(' ; ').map((m) => m.trim()), ...(hint ? { hint } : {}) };
      });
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
    const fromPack = pack.words.map((w) => ({
      id: w.id,
      term: w.term,
      translations: [...w.translations],
      ...(w.hint ? { hint: w.hint } : {}),
    }));
    const byId = (a: GlossLine, b: GlossLine) => a.id.localeCompare(b.id);
    expect([...fromPack].sort(byId)).toEqual([...glosses()].sort(byId));
  });

  it('gives every sense of a repeated word its own id, ending in the sense name', () => {
    const repeated = pack.words.filter((w) => pack.words.filter((o) => o.term === w.term).length > 1);
    expect(repeated.length).toBeGreaterThan(0);
    for (const word of repeated) expect(word.id).toMatch(new RegExp(`^en-es\\.${word.term}\\.[a-z]+$`));
  });

  it('keeps regional variants inside one word, so any of them is accepted', () => {
    const car = pack.words.find((w) => w.id === 'en-es.car');
    expect(car?.translations).toEqual(['coche', 'carro', 'auto']);
  });
});
