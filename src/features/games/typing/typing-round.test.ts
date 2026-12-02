import { testWord } from '../test-words';
import { planTypingRound } from '../type-word/round';
import { markMisses } from './mark-misses';
import { giveUp, hintsUsed, startTyping, submitTyped } from './typing-round';
import type { TypingState } from './typing-round';

const take = testWord('take', 'receive', ['recibir']);
const get = testWord('get', 'obtain', ['recibir']);
const elsewhere = { ...testWord('x', 'gain', ['recibir']), packId: 'fr:es' };
const round = planTypingRound(take, [take, get, elsewhere]);
const typing = (...answers: string[]): TypingState =>
  answers.reduce((state, typed) => submitTyped(round, state, typed), startTyping);

describe('planTypingRound', () => {
  it('takes the language and the other answers from the word\'s own pack', () => {
    expect(round.targetLanguage).toBe('en');
    expect(round.alternatives).toEqual(['receive', 'obtain']);
  });
});

describe('a typing round', () => {
  it('is right with no hint when the word is typed at once', () => {
    const state = typing('Receive');
    expect([state.outcome, hintsUsed(state), state.miss]).toEqual(['correct', 0, null]);
  });

  it('gives one more try after a typo, which then counts as a hint', () => {
    const almost = typing('recieve');
    expect([almost.outcome, almost.notice]).toEqual([null, 'almost']);
    const state = typing('recieve', 'receive');
    expect([state.outcome, hintsUsed(state), state.miss]).toEqual(['correct', 1, 'recieve']);
  });

  it('is wrong on a second miss, however close', () => {
    expect(typing('recieve', 'receve').outcome).toBe('wrong');
  });

  it('asks again, with no penalty, for another word with that meaning', () => {
    expect(typing('obtain').notice).toBe('other-word');
    const state = typing('obtain', 'receive');
    expect([state.outcome, hintsUsed(state)]).toEqual(['correct', 0]);
  });

  it('is wrong at once for anything else, and for giving up', () => {
    expect(typing('house').outcome).toBe('wrong');
    expect(giveUp(startTyping).outcome).toBe('wrong');
  });

  it('ignores an empty answer and anything after the round is decided', () => {
    expect(typing('  ')).toBe(startTyping);
    expect(typing('house', 'receive').outcome).toBe('wrong');
    expect(giveUp(typing('receive')).outcome).toBe('correct');
  });
});

describe('markMisses', () => {
  const marked = (term: string, typed: string, language = 'en') =>
    markMisses(term, typed, language)
      .map((segment) => (segment.missed ? `[${segment.text}]` : segment.text))
      .join('');

  it('marks the letters of the word that were left out or got wrong', () => {
    expect(marked('receive', 'receve')).toBe('rece[i]ve');
    expect(marked('receive', 'recaive')).toBe('rec[e]ive');
    expect(marked('café', 'cafe', 'fr')).toBe('caf[é]');
  });

  it('keeps the word as written and ignores case', () => {
    expect(marked('Monday', 'monday')).toBe('Monday');
    expect(marked('Monday', 'x')).toBe('[Monday]');
    expect(marked("o'clock", 'o’clok')).toBe("o'clo[c]k");
  });
});

it('takes a verb typed with or without its "to"', () => {
  const round = planTypingRound({ ...testWord('eat'), citationForm: 'to eat' }, []);
  for (const typed of ['eat', 'to eat']) expect(submitTyped(round, startTyping, typed).outcome).toBe('correct');
});

