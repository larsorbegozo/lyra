import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { hasLanguageTitle } from '@/i18n/language-name';
import { isFlag } from '@/ui/flag';

import upcomingFile from '../../../content/upcoming-languages.json';
import { upcomingLanguages, upcomingLanguagesFrom } from './upcoming-languages';

describe('upcoming languages', () => {
  it("reads the list for one learner's language and drops entries of the wrong shape", () => {
    const file = {
      es: [{ language: 'fr', flag: 'fr' }, { language: 'it' }, 'de', null, { language: 7, flag: 'pt' }],
      de: [{ language: 'en', flag: 'us' }],
    };
    expect(upcomingLanguagesFrom(file, 'es')).toEqual([{ language: 'fr', flag: 'fr' }]);
    expect(upcomingLanguagesFrom(file, 'de')).toEqual([{ language: 'en', flag: 'us' }]);
  });

  it('gives nothing for a learner language the file does not list, or a file of the wrong shape', () => {
    expect(upcomingLanguagesFrom({ es: [] }, 'ja')).toEqual([]);
    expect(upcomingLanguagesFrom({ es: 'fr' }, 'es')).toEqual([]);
    expect(upcomingLanguagesFrom(null, 'es')).toEqual([]);
    expect(upcomingLanguagesFrom({}, 'toString')).toEqual([]);
  });

  it('leaves out a language that is already installed', () => {
    const languages = upcomingLanguages('es', new Set(['fr'])).map((upcoming) => upcoming.language);
    expect(languages).not.toContain('fr');
    expect(languages.length).toBeGreaterThan(0);
  });
});

describe('the content that names flags and languages', () => {
  it('only names flags the app can draw and languages the interface can name', () => {
    const named = upcomingLanguagesFrom(upcomingFile, 'es');
    expect(named.length).toBeGreaterThan(0);
    for (const { language, flag } of named) {
      expect(isFlag(flag)).toBe(true);
      expect(hasLanguageTitle(language)).toBe(true);
    }
  });

  it('draws the flag every bundled pack names', () => {
    for (const pack of BUNDLED_PACKS) expect(pack.flag === undefined || isFlag(pack.flag)).toBe(true);
  });
});
