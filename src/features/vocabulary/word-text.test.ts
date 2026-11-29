import { testWord } from '@/features/games/test-words';

import { citationPrefix, shownTerm } from './word-text';

describe('how a word is named', () => {
  it('shows the citation form, and the term when there is none', () => {
    expect(shownTerm({ ...testWord('eat'), citationForm: 'to eat' })).toBe('to eat');
    expect(shownTerm(testWord('dog'))).toBe('dog');
  });

  it('finds what the form puts before the term, and nothing when it is not a prefix', () => {
    expect(citationPrefix({ ...testWord('eat'), citationForm: 'to eat' })).toBe('to ');
    expect(citationPrefix({ ...testWord('haus'), citationForm: 'das Haus' })).toBe('');
    expect(citationPrefix(testWord('dog'))).toBe('');
  });
});
