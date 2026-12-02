import type { SqlDatabase } from '@/data/sql-database';
import { listStudiedLanguages } from '@/data/word-repository';
import type { StudiedLanguage } from '@/data/word-repository';
import { loadInstalledPacks } from '@/features/constellation/load-installed-packs';

import { upcomingLanguages } from './upcoming-languages';
import type { UpcomingLanguage } from './upcoming-languages';

/** A language the learner has started, as a row of the menu. */
export interface StartedLanguage {
  packId: string;
  /** BCP 47 code of the language taught. */
  language: string;
  flag: string | null;
  /** Lit stars: the words started. */
  stars: number;
  /** Groups with an open part. */
  groups: number;
}

/** What the language menu shows (design/DESIGN.md §14, Language menu). */
export interface LanguageMenu {
  /** BCP 47 code of the language the learner reads translations in: the menu shows only languages taught in it. */
  learnerLanguage: string;
  /** The current language first: today, the first installed pack. */
  started: StartedLanguage[];
  upcoming: UpcomingLanguage[];
}

/** The language being studied, as Inicio's switch shows it. */
export type CurrentLanguage = Pick<StudiedLanguage, 'targetLanguage' | 'flag'>;

/** The language being studied, for the switch on Inicio. Null before any pack is installed. */
export async function loadCurrentLanguage(db: SqlDatabase): Promise<CurrentLanguage | null> {
  const [current] = await listStudiedLanguages(db);
  return current === undefined ? null : { targetLanguage: current.targetLanguage, flag: current.flag };
}

/** The menu as the database has it now. Null before any pack is installed. */
export async function loadLanguageMenu(db: SqlDatabase): Promise<LanguageMenu | null> {
  const [studied, packs] = await Promise.all([listStudiedLanguages(db), loadInstalledPacks(db)]);
  const current = studied[0];
  if (current === undefined) return null;
  const { learnerLanguage } = current;
  const ownPacks = studied.filter((pack) => pack.learnerLanguage === learnerLanguage);
  const openGroups = new Map(
    packs.map(({ packId, groups, state }) => [
      packId,
      groups.filter((group) => group.parts.some((part) => state.openPartIds.has(part.id))).length,
    ]),
  );
  return {
    learnerLanguage,
    started: ownPacks.map((pack) => ({
      packId: pack.packId,
      language: pack.targetLanguage,
      flag: pack.flag,
      stars: pack.startedWords,
      groups: openGroups.get(pack.packId) ?? 0,
    })),
    upcoming: upcomingLanguages(learnerLanguage, new Set(ownPacks.map((pack) => pack.targetLanguage))),
  };
}
