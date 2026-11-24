import { findAmbiguousWords } from './ambiguity';
import type { PackWord } from './types';

function word(id: string, term: string, translations: string[], hint?: string): PackWord {
  return { id, term, translations, ...(hint ? { hint } : {}) };
}

describe('findAmbiguousWords', () => {
  it('finds nothing when every term and translation is its own', () => {
    expect(findAmbiguousWords([word('a', 'cat', ['gato']), word('b', 'dog', ['perro'])])).toEqual([]);
  });

  it('finds two senses of the same term, ignoring case and spaces', () => {
    const words = [word('a', 'right', ['correcto']), word('b', 'Right ', ['derecho']), word('c', 'cat', ['gato'])];
    expect(findAmbiguousWords(words)).toEqual([
      { id: 'a', reason: 'shares term "right" with another word' },
      { id: 'b', reason: 'shares term "right" with another word' },
    ]);
  });

  it('finds words that share a translation, such as morning and tomorrow', () => {
    const words = [word('m', 'morning', ['mañana']), word('t', 'tomorrow', ['Mañana', 'el día siguiente'])];
    expect(findAmbiguousWords(words).map((w) => w.id)).toEqual(['m', 't']);
  });

  it('does not count regional variants inside one word as a clash', () => {
    expect(findAmbiguousWords([word('a', 'car', ['coche', 'coche', 'carro', 'auto'])])).toEqual([]);
  });

  it('reports each word once, in pack order, even when it clashes several ways', () => {
    const words = [
      word('k', 'kid', ['niño', 'chico']),
      word('b', 'boy', ['chico', 'niño']),
      word('c', 'child', ['niño']),
    ];
    expect(findAmbiguousWords(words).map((w) => w.id)).toEqual(['k', 'b', 'c']);
  });
});
