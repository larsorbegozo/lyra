import type { StoredWord } from '@/data/word-repository';

import { testWord } from '../test-words';
import { planListeningRound } from './round';

const here: StoredWord = { ...testWord('here', 'here', ['aquí']), soundsLike: ['hear'] };
const hear = testWord('hear', 'hear', ['oír']);
// Shares its meaning with the sound-alike, so it would be as fair an answer as "oír" itself.
const listen = testWord('listen', 'listen', ['escuchar', 'oír']);
const side = testWord('right.side', 'right', ['derecha']);
const correct = testWord('right.correct', 'right', ['correcto']);
const others = ['casa', 'perro', 'mesa'].map((text) => testWord(text, text, [text]));

const offered = (word: StoredWord, pool: StoredWord[]) =>
  planListeningRound(word, pool, pool, () => 0.3).options.map((option) => option.text);

describe('planListeningRound', () => {
  it('never offers the meaning of a word that sounds the same', () => {
    expect(offered(here, [hear, listen, ...others]).sort()).toEqual(['aquí', 'casa', 'mesa', 'perro']);
  });

  it('never offers another sense of the same term', () => {
    expect(offered(correct, [side, ...others]).sort()).toEqual(['casa', 'correcto', 'mesa', 'perro']);
  });
});
