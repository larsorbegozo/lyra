import { isRoundComplete, pairsPerRound, shuffleTranslations, startRound, tap } from './round';
import type { MatchPair, RoundState } from './round';

const pair = (wordId: string, rated = true): MatchPair => ({ wordId, term: wordId, translation: `t-${wordId}`, hint: null, rated });
const pairs = [pair('cat'), pair('dog'), pair('fish')];
const fresh = (): RoundState => startRound(pairs, 0, () => 0.5);

describe('Word Match round', () => {
  it('matches a term with its own translation, in either order, and times it from the previous match', () => {
    let { state } = tap(fresh(), 'term', 'cat', 100);
    const first = tap(state, 'translation', 'cat', 1500);
    expect(first.outcome).toEqual({ kind: 'match', pair: pairs[0], correct: true, responseTimeMs: 1500 });

    state = tap(first.state, 'translation', 'dog', 2000).state;
    const second = tap(state, 'term', 'dog', 2600);
    expect(second.outcome).toMatchObject({ kind: 'match', correct: true, responseTimeMs: 1100 });
  });

  it('counts a wrong pair against both words, keeps them in play, and rates them wrong when matched later', () => {
    let { state } = tap(fresh(), 'term', 'cat', 0);
    const wrong = tap(state, 'translation', 'dog', 10);
    expect(wrong.outcome).toEqual({ kind: 'mismatch', termWordId: 'cat', translationWordId: 'dog' });
    expect(wrong.state.selected).toBeNull();
    expect(wrong.state.matched.size).toBe(0);

    state = tap(wrong.state, 'term', 'dog', 20).state;
    expect(tap(state, 'translation', 'dog', 30).outcome).toMatchObject({ kind: 'match', correct: false });
    expect(tap(tap(wrong.state, 'term', 'fish', 20).state, 'translation', 'fish', 30).outcome).toMatchObject({ correct: true });
  });

  it('moves the selection within a column, clears it on a second tap, and ignores matched tiles', () => {
    let { state } = tap(fresh(), 'term', 'cat', 0);
    state = tap(state, 'term', 'dog', 0).state;
    expect(state.selected).toEqual({ side: 'term', wordId: 'dog' });
    const cleared = tap(state, 'term', 'dog', 0);
    expect(cleared.state.selected).toBeNull();
    expect(cleared.outcome.kind).toBe('ignored');

    const matched = tap(tap(fresh(), 'term', 'cat', 0).state, 'translation', 'cat', 0).state;
    expect(tap(matched, 'term', 'cat', 0)).toEqual({ state: matched, outcome: { kind: 'ignored' } });
  });

  it('is complete when every pair is matched', () => {
    let state = fresh();
    for (const { wordId } of pairs) {
      expect(isRoundComplete(state)).toBe(false);
      state = tap(tap(state, 'term', wordId, 0).state, 'translation', wordId, 0).state;
    }
    expect(isRoundComplete(state)).toBe(true);
  });
});

describe('shuffleTranslations', () => {
  it('keeps every id and never leaves the column in the same order as the terms', () => {
    const ids = ['a', 'b', 'c', 'd'];
    const identity = () => 0.999;
    for (const random of [identity, () => 0, Math.random]) {
      const order = shuffleTranslations(ids, random);
      expect([...order].sort()).toEqual(ids);
      expect(order).not.toEqual(ids);
    }
  });
});

describe('pairsPerRound', () => {
  it('shows 5 pairs normally, fewer with large fonts or long text', () => {
    expect(pairsPerRound(1, 8)).toBe(5);
    expect(pairsPerRound(1.3, 8)).toBe(4);
    expect(pairsPerRound(2, 8)).toBe(3);
    expect(pairsPerRound(1, 40)).toBe(4);
  });
});
