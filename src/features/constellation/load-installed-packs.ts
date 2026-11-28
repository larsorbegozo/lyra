import type { KeyState } from '@/core/keys';
import { loadPackKeys } from '@/data/part-unlock-repository';
import type { TitledGroup } from '@/data/part-unlock-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listPackLanguages } from '@/data/word-repository';

/** One installed pack's groups and the key state and learned words derived for it. */
export interface InstalledPack {
  packId: string;
  packVersion: number;
  targetLanguage: string;
  groups: TitledGroup[];
  state: KeyState;
  learned: ReadonlySet<string>;
}

/** Every installed pack that has groups, in pack order, with its key state worked out. */
export async function loadInstalledPacks(db: SqlDatabase): Promise<InstalledPack[]> {
  const packs = await Promise.all(
    (await listPackLanguages(db)).map(async ({ packId, packVersion, targetLanguage }) => ({
      packId,
      packVersion,
      targetLanguage,
      ...(await loadPackKeys(db, packId)),
    })),
  );
  return packs.filter((pack) => pack.groups.length > 0);
}

/**
 * The packs of the language the learner sees in the sky: the first installed pack's, from every pack that teaches it.
 * Null when no group is installed.
 */
export async function loadSkyPacks(db: SqlDatabase): Promise<{ language: string; packs: InstalledPack[] } | null> {
  const packs = await loadInstalledPacks(db);
  const language = packs[0]?.targetLanguage;
  if (language === undefined) return null;
  return {
    language,
    packs: packs.filter((pack) => pack.targetLanguage === language),
  };
}
