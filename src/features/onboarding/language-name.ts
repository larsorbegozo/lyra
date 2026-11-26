import { fallbackLanguage, resources } from '@/i18n/resources';

const names = resources[fallbackLanguage].common.languages;

/** Whether the interface has a name for a language code, so `t(`languages.${code}`)` is a real key. */
export const hasLanguageName = (code: string): code is keyof typeof names => code in names;
