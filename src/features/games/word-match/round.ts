// Word Match (design/DESIGN.md §14): the rules of one round, as plain data. The board renders this state; it decides
// nothing itself. Kept free of React so every rule is unit-tested.

export const WORD_MATCH = { exerciseType: 'word-match', recallKind: 'recognition' } as const;

export interface MatchPair {
  wordId: string;
  /** The word in the target language (left column). */
  term: string;
  /** Its translations in the learner's language, as shown on the right tile. */
  translation: string;
  /** Tells apart words that share a term or a translation; shown under the term. */
  hint: string | null;
  /** False for a filler pair that only makes the round playable: it is matched like any other but never rated. */
  rated: boolean;
}

export type MatchSide = 'term' | 'translation';

export interface RoundState {
  pairs: readonly MatchPair[];
  /** The pairs in the order their translations are shown (shuffled, so rows never line up with their pair). */
  translationOrder: readonly MatchPair[];
  selected: { side: MatchSide; wordId: string } | null;
  matched: ReadonlySet<string>;
  /** Words that were part of a wrong pair this round: matched later, they count as wrong. */
  mistakes: ReadonlySet<string>;
  /** When the last pair was matched (or the round started), for each word's response time. */
  lastMatchAt: number;
}

export type TapOutcome =
  | { kind: 'ignored' }
  | { kind: 'selected' }
  | { kind: 'match'; pair: MatchPair; correct: boolean; responseTimeMs: number }
  | { kind: 'mismatch'; termWordId: string; translationWordId: string };

/** Fisher–Yates; if that happens to keep the terms' order, rotate it, so rows never line up with their pairs. */
export function shuffleTranslations<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const order = [...items];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const unchanged = order.length > 1 && order.every((item, i) => item === items[i]);
  return unchanged ? [...order.slice(1), order[0]] : order;
}

export function startRound(pairs: readonly MatchPair[], now: number, random?: () => number): RoundState {
  return {
    pairs,
    translationOrder: shuffleTranslations(pairs, random),
    selected: null,
    matched: new Set(),
    mistakes: new Set(),
    lastMatchAt: now,
  };
}

/**
 * One tap on a tile. The first tap selects; a tap on the other column completes a pair. Tapping the same column again
 * moves the selection, tapping the selected tile clears it, and matched tiles ignore taps.
 */
export function tap(state: RoundState, side: MatchSide, wordId: string, now: number): { state: RoundState; outcome: TapOutcome } {
  if (state.matched.has(wordId)) return { state, outcome: { kind: 'ignored' } };
  const { selected } = state;
  if (selected === null || selected.side === side) {
    const same = selected?.side === side && selected.wordId === wordId;
    return { state: { ...state, selected: same ? null : { side, wordId } }, outcome: { kind: same ? 'ignored' : 'selected' } };
  }
  const termWordId = side === 'term' ? wordId : selected.wordId;
  const translationWordId = side === 'translation' ? wordId : selected.wordId;
  if (termWordId !== translationWordId) {
    return {
      state: { ...state, selected: null, mistakes: new Set([...state.mistakes, termWordId, translationWordId]) },
      outcome: { kind: 'mismatch', termWordId, translationWordId },
    };
  }
  const pair = state.pairs.find((candidate) => candidate.wordId === termWordId);
  if (!pair) throw new Error(`"${termWordId}" is not in this round.`);
  return {
    state: { ...state, selected: null, matched: new Set([...state.matched, termWordId]), lastMatchAt: now },
    outcome: { kind: 'match', pair, correct: !state.mistakes.has(termWordId), responseTimeMs: now - state.lastMatchAt },
  };
}

export const isRoundComplete = (state: RoundState): boolean => state.matched.size === state.pairs.length;

/** Pairs on screen at once: 5, fewer at large font sizes or with long text so tiles never get cramped (§14). */
export function pairsPerRound(fontScale: number, longestText: number): number {
  const byFont = fontScale >= 1.6 ? 3 : fontScale >= 1.25 ? 4 : 5;
  return longestText > 24 ? Math.min(byFont, 4) : byFont;
}

/** The fewest pairs that still make a choice. A round with fewer rated words gets filler pairs. */
export const MIN_PAIRS = 3;
