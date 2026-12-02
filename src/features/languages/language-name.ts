import type { TFunction } from 'i18next';

import { hasLanguageName, hasLanguageTitle } from '@/i18n/language-name';

/** A language's name inside a sentence ("inglés"), or its code when the interface has no name for it. */
export const languageName = (t: TFunction, code: string): string =>
  hasLanguageName(code) ? t(`languages.${code}`) : code;

/** A language's name at the start of a row ("Inglés"), or its code when the interface has no name for it. */
export const languageTitle = (t: TFunction, code: string): string =>
  hasLanguageTitle(code) ? t(`languageTitles.${code}`) : code;
