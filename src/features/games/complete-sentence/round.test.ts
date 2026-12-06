import type { StoredWord } from '@/data/word-repository';

import { testWord } from '../test-words';
import { canCompleteSentence, planCompleteRound, splitExample } from './round';

const withExample = (term: string, example: string | null, translation: string | null = 'traducción'): StoredWord => ({
  ...testWord(term, term, [`t-${term}`]),
  example,
  exampleTranslation: translation,
});

describe('splitExample', () => {
  it('splits around the first whole-word match, ignoring case', () => {
    expect(splitExample('I need more sleep.', 'more')).toEqual({ before: 'I need ', after: ' sleep.' });
    expect(splitExample('More is better.', 'more')).toEqual({ before: '', after: ' is better.' });
    expect(splitExample('I love coffee, I love tea.', 'love')).toEqual({ before: 'I ', after: ' coffee, I love tea.' });
  });

  it('does not match inside a longer word, or an inflected form', () => {
    expect(splitExample('Tell me about it.', 'tell')).toEqual({ before: '', after: ' me about it.' });
    expect(splitExample('He is a better man.', 'bet')).toBeNull();
    expect(splitExample('He took a nap.', 'take')).toBeNull();
  });

  it('treats accented letters as letters, so other languages work', () => {
    expect(splitExample('Él habla español.', 'habla')).toEqual({ before: 'Él ', after: ' español.' });
    expect(splitExample('Ellos hablan.', 'habla')).toBeNull();
    expect(splitExample('Compré café.', 'caf')).toBeNull();
  });

  it('does not match when the term touches a combining mark, so a word is never cut in the middle', () => {
    expect(splitExample('Cafe\u0301 is hot.', 'Cafe')).toBeNull();
    expect(splitExample('Un e\u0301cole.', 'cole')).toBeNull();
    expect(splitExample('वह कि\u0902 है।', 'कि')).toBeNull();
    expect(splitExample('वह कि है।', 'कि')).toEqual({ before: 'वह ', after: ' है।' });
  });

  it('still matches next to punctuation and a whole decomposed word', () => {
    expect(splitExample('"More," he said.', 'more')).toEqual({ before: '"', after: '," he said.' });
    expect(splitExample('Cafe\u0301 is hot.', 'Cafe\u0301')).toEqual({ before: '', after: ' is hot.' });
  });

  it('takes the term literally, not as a pattern', () => {
    expect(splitExample('Is it a.b?', 'a.b')).toEqual({ before: 'Is it ', after: '?' });
    expect(splitExample('Is it axb?', 'a.b')).toBeNull();
  });
});

describe('canCompleteSentence', () => {
  it('needs an example that contains the term, and its translation', () => {
    expect(canCompleteSentence(withExample('more', 'I need more sleep.'))).toBe(true);
    expect(canCompleteSentence(withExample('take', 'He took a nap.'))).toBe(false);
    expect(canCompleteSentence(withExample('more', null))).toBe(false);
    expect(canCompleteSentence(withExample('more', 'I need more sleep.', null))).toBe(false);
  });
});

describe('planCompleteRound', () => {
  const word = withExample('more', 'I need more sleep.', 'Necesito dormir más.');
  const others = ['less', 'cold', 'late', 'rare'].map((term) => withExample(term, null));

  it('blanks the term, keeps the translation as the clue and offers terms', () => {
    const round = planCompleteRound(word, others, () => 0.4);
    expect([round.before, round.after, round.translation]).toEqual(['I need ', ' sleep.', 'Necesito dormir más.']);
    expect(round.options).toHaveLength(4);
    expect(round.options.find((option) => option.wordId === 'more')?.text).toBe('more');
  });

  it('refuses a word that cannot be completed', () => {
    expect(() => planCompleteRound(withExample('take', 'He took a nap.'), others)).toThrow('cannot be completed');
  });
});
