import upcoming from '../../../content/upcoming-languages.json';

/** A language the menu shows as "Pronto": planned for this learner's language, not taught yet. */
export interface UpcomingLanguage {
  /** BCP 47 code of the language that will be taught. */
  language: string;
  /** The key of the flag to draw for it. */
  flag: string;
}

const isUpcoming = (value: unknown): value is UpcomingLanguage =>
  typeof value === 'object' &&
  value !== null &&
  'language' in value &&
  'flag' in value &&
  typeof value.language === 'string' &&
  typeof value.flag === 'string';

/**
 * Reads the content file's list for one learner's language. The file crosses a boundary (content), so an entry of the
 * wrong shape is dropped rather than trusted.
 */
export function upcomingLanguagesFrom(file: unknown, learnerLanguage: string): UpcomingLanguage[] {
  if (typeof file !== 'object' || file === null || !Object.hasOwn(file, learnerLanguage)) return [];
  const list: unknown = (file as Record<string, unknown>)[learnerLanguage];
  return Array.isArray(list) ? list.filter(isUpcoming) : [];
}

/** The languages planned for this learner's language, in the file's order, leaving out any already installed. */
export function upcomingLanguages(learnerLanguage: string, installed: ReadonlySet<string>): UpcomingLanguage[] {
  return upcomingLanguagesFrom(upcoming, learnerLanguage).filter(({ language }) => !installed.has(language));
}
