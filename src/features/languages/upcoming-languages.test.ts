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
