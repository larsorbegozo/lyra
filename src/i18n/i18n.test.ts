import { createI18n } from './create-i18n';
import { pickLanguage } from './pick-language';
import { fallbackLanguage, resources, supportedLanguages } from './resources';

type Tree = { [key: string]: string | Tree };

/** { a: { b: 'x' } } becomes { 'a.b': 'x' }, so keys and texts compare directly. */
function flatten(tree: Tree, prefix = ''): Record<string, string> {
  return Object.entries(tree).reduce<Record<string, string>>(
    (flat, [key, value]) =>
      typeof value === 'string' ? { ...flat, [`${prefix}${key}`]: value } : { ...flat, ...flatten(value, `${prefix}${key}.`) },
    {},
  );
}

const placeholders = (text: string) => [...text.matchAll(/{{\s*(\w+)\s*}}/g)].map((m) => m[1]).sort();
const texts: Record<string, Record<string, string>> = Object.fromEntries(
  Object.entries(resources).map(([language, namespaces]) => [language, flatten(namespaces.common)]),
);
const reference = texts[fallbackLanguage];

describe('translation files', () => {
  it('ship the fallback language', () => {
    expect(supportedLanguages).toContain(fallbackLanguage);
  });

  it.each(supportedLanguages)('%s has the same keys as the fallback language', (language) => {
    expect(Object.keys(texts[language]).sort()).toEqual(Object.keys(reference).sort());
  });

  it.each(supportedLanguages)('%s has no empty text', (language) => {
    for (const text of Object.values(texts[language])) expect(text.trim()).not.toBe('');
  });

  it.each(supportedLanguages)('%s keeps the same {{placeholders}} as the fallback language', (language) => {
    for (const [key, text] of Object.entries(texts[language])) {
      expect(placeholders(text)).toEqual(placeholders(reference[key]));
    }
  });
});

describe('createI18n', () => {
  it('translates a key', () => {
    expect(createI18n(fallbackLanguage).t('app.tagline')).toBe('Aprende vocabulario jugando');
  });

  it('picks the right plural form', () => {
    const i18n = createI18n(fallbackLanguage);
    expect(i18n.t('session.wordsLearned', { count: 1 })).toBe('1 palabra aprendida');
    expect(i18n.t('session.wordsLearned', { count: 5 })).toBe('5 palabras aprendidas');
  });

  it('falls back to the fallback language for an unsupported language', () => {
    expect(createI18n('xx').t('app.tagline')).toBe('Aprende vocabulario jugando');
  });
});

describe('pickLanguage', () => {
  const supported = ['es', 'fr'];

  it('matches a regional tag to its base language', () => {
    expect(pickLanguage(['es-MX'], supported, 'es')).toBe('es');
  });

  it('takes the first preferred language that is supported', () => {
    expect(pickLanguage(['de-DE', 'fr-CA', 'es-ES'], supported, 'es')).toBe('fr');
  });

  it('falls back when nothing matches or the list is empty', () => {
    expect(pickLanguage(['de-DE'], supported, 'es')).toBe('es');
    expect(pickLanguage([], supported, 'es')).toBe('es');
  });
});
