import { fallbackLanguage, resources } from './resources';

const names = resources[fallbackLanguage].common.languages;

/** Whether the interface has a name for a language code, so `t(`languages.${code}`)` is a real key. */
export const hasLanguageName = (code: string): code is keyof typeof names => code in names;

const titles = resources[fallbackLanguage].common.languageTitles;

/** Whether the interface has a language's name as a title (the start of a row), so `languageTitles.<code>` is a key. */
export const hasLanguageTitle = (code: string): code is keyof typeof titles => code in titles;
