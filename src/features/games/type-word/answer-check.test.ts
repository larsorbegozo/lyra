import { testWord as word } from '../test-words';
import { alternativeTerms, checkAnswer, withoutPrefix } from './answer-check';

const check = (typed: string, term: string, language = 'en', alternatives: string[] = []) =>
  checkAnswer(typed, term, alternatives, language);

describe('checkAnswer', () => {
  it('ignores case, extra spaces and apostrophe style', () => {
    expect(check('  Receive ', 'receive')).toBe('exact');
    expect(check('ice   cream', 'ice cream')).toBe('exact');
    expect(check('o’clock', "o'clock")).toBe('exact');
  });

  it('treats composed and decomposed letters as the same', () => {
    expect(check('café', 'café', 'fr')).toBe('exact');
  });

  it('lowercases with the rules of the target language', () => {
    expect(check('IŞIK', 'ışık', 'tr')).toBe('exact');
  });

  it.each([
    ['changed', 'recaive'],
    ['missing', 'receve'],
    ['added', 'receiive'],
    ['swapped', 'recieve'],
    ['missing at the end', 'receiv'],
    ['added at the start', 'rreceive'],
  ])('gives another try for one letter %s', (_, typed) => {
    expect(check(typed, 'receive')).toBe('close');
  });

  it('rejects two typos', () => {
    expect(check('recieve ', 'received')).toBe('wrong');
    expect(check('rceeve', 'receive')).toBe('wrong');
    expect(check('', 'receive')).toBe('wrong');
  });

  it('allows no typo in words shorter than five characters', () => {
    expect(check('tace', 'take')).toBe('wrong');
    expect(check('hose', 'house')).toBe('close');
  });

  it.each([
    ['cafe', 'café', 'fr'],
    ['si', 'sí', 'es'],
    ['ano', 'año', 'es'],
    ['nino', 'niño', 'es'],
    ['é', 'e', 'fr'],
    ['ελλαδα', 'Ελλάδα', 'el'],
  ])('gives another try when only accents differ: %s for %s', (typed, term, language) => {
    expect(check(typed, term, language)).toBe('close');
  });

  it('does not treat marks that change the sound as accents', () => {
    expect(check('か', 'が', 'ja')).toBe('wrong');
    expect(check('कम', 'काम', 'hi')).toBe('wrong');
  });

  it('recognizes another word with the asked meaning, even one letter away', () => {
    expect(check('Carry', 'take', 'en', ['carry'])).toBe('other-word');
    expect(check('begin', 'begun', 'en', ['begin'])).toBe('other-word');
  });
});

describe('a citation prefix such as "to "', () => {
  const check = (typed: string, term: string, alternatives: string[] = []) =>
    checkAnswer(withoutPrefix(typed, 'to ', 'en'), term, alternatives, 'en');

  it('is optional: the word counts with or without it', () => {
    expect(check('eat', 'eat')).toBe('exact');
    expect(check('To  Eat', 'eat')).toBe('exact');
    expect(check('to start', 'begin', ['start'])).toBe('other-word');
  });

  it('does not make a short word forgive a typo', () => {
    expect(check('to do', 'go')).toBe('wrong');
    expect(check('to understnad', 'understand')).toBe('close');
  });

  it('is only removed when a word follows it', () => {
    expect(withoutPrefix('today', 'to ', 'en')).toBe('today');
    expect(withoutPrefix('to', 'to ', 'en')).toBe('to');
    expect(withoutPrefix('to eat', '', 'en')).toBe('to eat');
  });
});

describe('alternativeTerms', () => {
  const take = word('take', 'take', ['llevar', 'tomar']);

  it('lists the words that mean what the prompt shows', () => {
    const pool = [word('carry', 'carry', ['Llevar']), word('drink', 'drink', ['tomar']), word('go', 'go', ['ir'])];

    // The word's own term may be among them: an exact answer is checked first.
    expect(alternativeTerms(take, [take, ...pool])).toEqual(['take', 'carry']);
  });
});
