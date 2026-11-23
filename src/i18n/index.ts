import { getLocales } from 'expo-localization';

import { createI18n } from './create-i18n';
import { pickLanguage } from './pick-language';
import { fallbackLanguage, supportedLanguages } from './resources';

const deviceTags = getLocales().map((locale) => locale.languageTag);

// Importing this module (once, from the root layout) sets up translations for the whole app.
createI18n(pickLanguage(deviceTags, supportedLanguages, fallbackLanguage));
