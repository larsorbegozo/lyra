import type { SqlDatabase } from '@/data/sql-database';

import { keyListOf } from '../groups/key-list';
import { skyGroups } from './language-sky';
import type { LanguageSky } from './language-sky';
import { loadSkyPacks } from './load-installed-packs';

/**
 * The language sky as it is in the database right now, or null when no group is installed. It is the language of the first
 * installed pack; the sky holds that language's groups from every pack that teaches it.
 */
export async function loadLanguageSky(db: SqlDatabase): Promise<LanguageSky | null> {
  const sky = await loadSkyPacks(db);
  if (sky === null) return null;
  const { keys, freePicks } = keyListOf(sky.packs);
  return {
    language: sky.language,
    groups: sky.packs.flatMap(({ groups, state, learned }) => skyGroups(groups, state, learned)),
    keys,
    freePicks,
  };
}
