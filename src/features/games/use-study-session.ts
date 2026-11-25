import { useCallback, useEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import type { GameResult } from '@/core/learning';
import { isSessionComplete, startSession } from '@/core/session';
import type { SessionState } from '@/core/session';
import type { SqlDatabase } from '@/data/sql-database';
import { getWords, listWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';
import { haptics, play as playHaptic } from '@/ui/haptics';

import type { GameRound } from './game';
import { planRound } from './plan-round';
import { GAMES } from './registry';
import { openSessionRunner } from './session-runner';
import type { SessionRunner } from './session-runner';

/** Pack words outside the session that games can use as distractors or unrated fillers. */
const OTHERS_POOL = 12;

export type StudyPhase =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'failed' }
  | { kind: 'intro'; card: StoredWord; remaining: StoredWord[]; round: GameRound; roundNumber: number }
  | { kind: 'play'; round: GameRound; roundNumber: number }
  | { kind: 'results'; correct: number; total: number };

export interface StudySession {
  phase: StudyPhase;
  /** For the header's progress bar. */
  progress: { done: number; total: number };
  /** Leaves the current intro card for the next one, or for the round. */
  continueIntro: () => void;
  onResult: (result: GameResult) => void;
  onRoundComplete: () => void;
  /** Starts another session (the results screen's "Seguir"). */
  restart: () => void;
}

/** What one session keeps between renders. Never rendered directly; the phase and progress are. */
interface Live {
  runner: SessionRunner | null;
  session: SessionState;
  words: Map<string, StoredWord>;
  others: StoredWord[];
  introduced: Set<string>;
  /** The first answer to each word, for the results screen. */
  firstAnswers: Map<string, boolean>;
  /** Answers are saved one after another, in the order they were given. */
  saving: Promise<void>;
  roundNumber: number;
}

/**
 * Runs an Aprender session (design/DESIGN.md §14): plans rounds from the session queue, introduces new words, saves
 * each first attempt through the session runner and ends on the results. The screen only renders the phase.
 */
export function useStudySession(db: SqlDatabase): StudySession {
  const { fontScale } = useWindowDimensions();
  const [phase, setPhase] = useState<StudyPhase>({ kind: 'loading' });
  const [session, setSession] = useState<SessionState>(() => startSession([]));
  const live = useRef<Live>({
    runner: null,
    session: startSession([]),
    words: new Map(),
    others: [],
    introduced: new Set(),
    firstAnswers: new Map(),
    saving: Promise.resolve(),
    roundNumber: 0,
  });

  const fail = useCallback((error: unknown) => {
    console.error('The session could not continue.', error);
    setPhase({ kind: 'failed' });
  }, []);

  const advance = useCallback(() => {
    const state = live.current;
    if (isSessionComplete(state.session)) {
      const answers = [...state.firstAnswers.values()];
      setPhase({ kind: 'results', correct: answers.filter(Boolean).length, total: answers.length });
      playHaptic(haptics.sessionComplete);
      return;
    }
    const plan = planRound(GAMES, state.session, state.words, state.others, state.introduced, { fontScale });
    plan.intro.forEach((word) => state.introduced.add(word.id));
    state.roundNumber += 1;
    const [card, ...remaining] = plan.intro;
    setPhase(
      card === undefined
        ? { kind: 'play', round: plan.round, roundNumber: state.roundNumber }
        : { kind: 'intro', card, remaining, round: plan.round, roundNumber: state.roundNumber },
    );
  }, [fontScale]);

  // Callers show the loading phase first; the first session starts in it.
  const start = useCallback(async () => {
    const state = live.current;
    state.runner ??= await openSessionRunner({ db, now: () => new Date() });
    const next = await state.runner.begin();
    if (next.queue.length === 0) {
      setPhase({ kind: 'empty' });
      return;
    }
    const ids = next.queue.map((item) => item.wordId);
    const [words, pool] = await Promise.all([getWords(db, ids), listWords(db, OTHERS_POOL + ids.length)]);
    state.session = next;
    state.words = words;
    state.others = pool.filter((word) => !words.has(word.id));
    state.firstAnswers = new Map();
    setSession(next);
    advance();
  }, [db, advance]);

  useEffect(() => {
    start().catch(fail);
  }, [start, fail]);

  const onResult = (result: GameResult) => {
    const state = live.current;
    if (!state.firstAnswers.has(result.wordId)) state.firstAnswers.set(result.wordId, result.correct);
    state.saving = state.saving.then(async () => {
      if (!state.runner) throw new Error('The session runner is not open.');
      state.session = await state.runner.submit(state.session, result);
      setSession(state.session);
    });
    state.saving.catch(fail);
  };

  return {
    phase,
    progress: { done: session.answered, total: session.answered + session.queue.length },
    continueIntro: () => {
      if (phase.kind !== 'intro') return;
      const [card, ...remaining] = phase.remaining;
      setPhase(
        card === undefined
          ? { kind: 'play', round: phase.round, roundNumber: phase.roundNumber }
          : { ...phase, card, remaining },
      );
    },
    onResult,
    onRoundComplete: () => {
      live.current.saving.then(advance, () => undefined);
    },
    restart: () => {
      setPhase({ kind: 'loading' });
      start().catch(fail);
    },
  };
}
