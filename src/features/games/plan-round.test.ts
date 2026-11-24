import { startSession } from '@/core/session';
import type { SessionItem } from '@/core/session';
import type { StoredWord } from '@/data/word-repository';

import { planRound } from './plan-round';

const word = (id: string, term = id, translations = [`t-${id}`]): StoredWord => ({
  id,
  term,
  translations,
  hint: null,
  example: null,
  exampleTranslation: null,
  audio: null,
  exampleAudio: null,
  packId: 'en:es',
});
const item = (wordId: string, kind: SessionItem['kind'] = 'new', retry = false): SessionItem => ({ wordId, kind, retry });
const dictionary = (list: StoredWord[]) => new Map(list.map((w) => [w.id, w]));

const ids = Array.from({ length: 8 }, (_, i) => `w${i + 1}`);
const words = dictionary(ids.map((id) => word(id)));
const fillers = [word('f1'), word('f2'), word('f3')];

describe('planRound', () => {
  it('takes five pairs from the head of the queue and introduces the new words not yet seen', () => {
    const session = startSession([item('w1', 'review'), ...ids.slice(1).map((id) => item(id))]);
    const round = planRound(session, words, fillers, new Set(['w2']), 1);
    expect(round.pairs.map((pair) => pair.wordId)).toEqual(['w1', 'w2', 'w3', 'w4', 'w5']);
    expect(round.pairs.every((pair) => pair.rated)).toBe(true);
    expect(round.intro.map((w) => w.id)).toEqual(['w3', 'w4', 'w5']);
  });

  it('never re-introduces a retry', () => {
    const round = planRound(startSession([item('w1', 'new', true), item('w2'), item('w3')]), words, fillers, new Set(), 1);
    expect(round.intro.map((w) => w.id)).toEqual(['w2', 'w3']);
  });

  it('uses fewer pairs at large font sizes and with long text', () => {
    const session = startSession(ids.map((id) => item(id)));
    expect(planRound(session, words, fillers, new Set(), 2).pairs).toHaveLength(3);
    const long = dictionary([...words.values(), word('w1', 'w1', ['una traducción larguísima, de verdad'])]);
    expect(planRound(session, long, fillers, new Set(), 1).pairs).toHaveLength(4);
  });

  it('adds unrated filler pairs when fewer than three words are left, never one already in the round', () => {
    const round = planRound(startSession([item('f1', 'review')]), dictionary([...words.values(), fillers[0]]), fillers, new Set(), 1);
    expect(round.pairs.map((pair) => [pair.wordId, pair.rated])).toEqual([
      ['f1', true],
      ['f2', false],
      ['f3', false],
    ]);
  });

  it('shows all translations of a word on its tile', () => {
    const round = planRound(startSession([item('x')]), dictionary([word('x', 'save', ['guardar', 'ahorrar'])]), fillers, new Set(), 1);
    expect(round.pairs[0].translation).toBe('guardar / ahorrar');
  });

  it('refuses a queued word that was not loaded', () => {
    expect(() => planRound(startSession([item('missing')]), words, fillers, new Set(), 1)).toThrow('not loaded');
  });
});
