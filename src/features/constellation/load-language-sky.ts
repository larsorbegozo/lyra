import { loadPackKeys } from '@/data/part-unlock-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listWordGroups } from '@/data/word-repository';

import { skyGroups } from './language-sky';
import type { LanguageSky } from './language-sky';

/**
 * The language sky as it is in the database right now, or null when no group is installed. It is the language of the first
 * installed pack; the sky holds that language's groups from every pack that teaches it.
 */
export async function loadLanguageSky(db: SqlDatabase): Promise<LanguageSky | null> {
  const all = await listWordGroups(db);
  const language = all[0]?.targetLanguage;
  if (language === undefined) return null;
  const inSky = all.filter((group) => group.targetLanguage === language);
  const packIds = [...new Set(inSky.map((group) => group.packId))];
  const titles = new Map(inSky.map((group) => [group.id, group.title]));
  const packs = await Promise.all(packIds.map((packId) => loadPackKeys(db, packId)));
  return {
    language,
    groups: packs.flatMap(({ groups, state, learned }) => skyGroups(titles, groups, state, learned)),
    keys: packs.reduce((sum, { state }) => sum + state.keys, 0),
  };
}
