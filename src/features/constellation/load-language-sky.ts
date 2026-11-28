import type { SqlDatabase } from '@/data/sql-database';

import { skyGroups } from './language-sky';
import type { LanguageSky } from './language-sky';
import { loadInstalledPacks } from './load-installed-packs';

/**
 * The language sky as it is in the database right now, or null when no group is installed. It is the language of the first
 * installed pack; the sky holds that language's groups from every pack that teaches it.
 */
export async function loadLanguageSky(db: SqlDatabase): Promise<LanguageSky | null> {
  const packs = await loadInstalledPacks(db);
  const language = packs[0]?.targetLanguage;
  if (language === undefined) return null;
  const inSky = packs.filter((pack) => pack.targetLanguage === language);
  return {
    language,
    groups: inSky.flatMap(({ groups, state, learned }) => skyGroups(groups, state, learned)),
    keys: inSky.reduce((sum, { state }) => sum + state.keys, 0),
  };
}
