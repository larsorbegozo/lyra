import { BUNDLED_PACKS } from '@/data/bundled-packs';

import { hasLanguageName } from './language-name';

it('has a name for the language every bundled pack teaches', () => {
  expect(BUNDLED_PACKS.map((pack) => pack.targetLanguage).filter((code) => !hasLanguageName(code))).toEqual([]);
});
