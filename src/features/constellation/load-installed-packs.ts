import type { KeyState } from '@/core/keys';
import { loadPackKeys } from '@/data/part-unlock-repository';
import type { TitledGroup } from '@/data/part-unlock-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listPackLanguages } from '@/data/word-repository';

/** One installed pack's groups and the key state and learned words derived for it. */
export interface InstalledPack {
  targetLanguage: string;
  groups: TitledGroup[];
  state: KeyState;
  learned: ReadonlySet<string>;
}

/** Every installed pack that has groups, in pack order, with its key state worked out. */
export async function loadInstalledPacks(db: SqlDatabase): Promise<InstalledPack[]> {
  const packs = await Promise.all(
    (await listPackLanguages(db)).map(async ({ packId, targetLanguage }) => ({
      targetLanguage,
      ...(await loadPackKeys(db, packId)),
    })),
  );
  return packs.filter((pack) => pack.groups.length > 0);
}
