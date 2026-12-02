import { testWord } from '../test-words';
import { planTypingRound } from './round';

describe('planTypingRound', () => {
  it('takes the language and the other answers from the word\'s own pack', () => {
    const take = testWord('take', 'receive', ['recibir']);
    const get = testWord('get', 'obtain', ['recibir']);
    const elsewhere = { ...testWord('x', 'gain', ['recibir']), packId: 'fr:es' };
    const round = planTypingRound(take, [take, get, elsewhere]);
    expect(round.targetLanguage).toBe('en');
    expect(round.alternatives).toEqual(['receive', 'obtain']);
  });
});
