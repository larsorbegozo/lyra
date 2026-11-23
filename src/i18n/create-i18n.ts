// Hermes has no Intl.PluralRules; without this only the "one" and "other" forms resolve. Must load before i18next.
import 'intl-pluralrules';

import { createInstance, type i18n } from 'i18next';
import { initReactI18next } from 'react-i18next';

import { defaultNS, fallbackLanguage, resources, supportedLanguages } from './resources';

/** A configured i18next instance with the bundled translations. Resources are in memory, so it works offline and sync. */
export function createI18n(language: string): i18n {
  const instance = createInstance();
  instance.use(initReactI18next).init({
    resources,
    lng: language,
    fallbackLng: fallbackLanguage,
    supportedLngs: supportedLanguages,
    defaultNS,
    initAsync: false,
    interpolation: { escapeValue: false },
  });
  return instance;
}
