import { useCallback, useEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';

import type { GameResult } from '@/core/learning';
import type { Completed } from '@/core/quests';
import { deferItem, isSessionComplete, startSession } from '@/core/session';
import type { FinishedSession, SessionState } from '@/core/session';
import { loadWordProgress } from '@/data/review-repository';
import type { WordProgress } from '@/data/review-repository';
import { loadPreferences } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { getWords, listAllWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';
import { loadPartsSky } from '@/features/constellation/load-parts-sky';
import type { PartsSky } from '@/features/constellation/parts-sky';
import type { SessionAnswers } from '@/features/lyra/session-moment';
import { loadCompleted } from '@/features/quests/load-completed';
import { warmQuestHistory } from '@/features/quests/warm-quests';
import { requestReminders } from '@/features/reminders/request-reminders';
import { requestSync } from '@/features/sync/syncer';
import { giveFeedback } from '@/ui/feedback';

import { distractorPool } from './choice/choice';
import { loadDayResult } from './day-result';
import type { DayResult } from './day-result';
import type { GameRound } from './game';
import { planRound } from './plan-round';
import { GAMES, LISTENING_EXERCISES } from './registry';
import { openSessionRunner } from './session-runner';
import type { SessionPlan, SessionRunner } from './session-runner';
import { focusOnWord, summarizeSession } from './session-summary';
import type { SessionSummary } from './session-summary';

/** Pack words outside the session that games can use as distractors or unrated fillers. */
const OTHERS_PER_KIND = 40;

export type StudyPhase =
  | { kind: 'loading' }
  | { kind: 'empty' }
  | { kind: 'failed' }
  | { kind: 'intro'; card: StoredWord; remaining: StoredWord[]; round: GameRound; roundNumber: number }
  | { kind: 'play'; round: GameRound; roundNumber: number }
  /** The last answer is in and the results are being worked out: a night sky stands in at once, so the app never looks stuck. */
  | { kind: 'finishing' }
  /**
   * `summary` is null when the sky could not be read, and `day` when the session could not be recorded or read back: the
   * results then leave that part out. `practiceOnly` is true when an answer was stored without a rating (Repaso).
   */
  | {
      kind: 'results';
      answers: SessionAnswers;
      summary: SessionSummary | null;
      day: DayResult | null;
      practiceOnly: boolean;
      /** The quests and achievements the session completed. Null until worked out, or when it could not be. */
      completed: Completed | null;
    };

export interface StudySession {
  phase: StudyPhase;
  /** For the header's progress bar. */
  progress: { done: number; total: number };
  /** Leaves the current intro card for the next one, or for the round. */
  continueIntro: () => void;
  onResult: (result: GameResult) => void;
  onRoundComplete: () => void;
  /** Leaves listening out for the rest of the session; the round's word comes back at the end, another way. */
  onCannotListen: () => void;
  /** Whether a new word's recording plays by itself on its card (Ajustes). */
  newWordAudio: boolean;
  /** Starts another session of the same plan (the results screen's second button). */
  restart: () => void;
}

/** What one session keeps between renders. Never rendered directly; the phase and progress are. */
interface Live {
  runner: SessionRunner | null;
  session: SessionState;
  words: Map<string, StoredWord>;
  /** The progress of the session words when the session began. */
  wordProgress: Map<string, WordProgress>;
  others: StoredWord[];
  allWords: StoredWord[];
  introduced: Set<string>;
  /** False once the learner turned listening off, in Ajustes or for this session. */
  listening: boolean;
  /** The first answer to each word, for the results screen. */
  firstAnswers: Map<string, boolean>;
  /** The words whose answer is practice only: stored without a rating, so it moves nothing (Repaso). */
  practiceOnly: Set<string>;
  /** The open parts as the session found them, for the results screen to show what the session changed. */
  skyBefore: PartsSky | null;
  /** Answers are saved one after another, in the order they were given. */
  saving: Promise<void>;
  roundNumber: number;
}

/** The sky only decorates the results, so a sky that cannot be read costs the results their constellation, not the session. */
async function readSky(db: SqlDatabase): Promise<PartsSky | null> {
  try {
    return await loadPartsSky(db, new Date());
  } catch (error) {
    console.error('The sky could not be read for the results.', error);
    return null;
  }
}

/** What the finished session did for the day, or null when it cannot be read: the results then leave that part out. */
async function dayWithin(db: SqlDatabase, session: FinishedSession): Promise<DayResult | null> {
  try {
    return await loadDayResult(db, session);
  } catch (error) {
    console.error('The finished session could not be read back.', error);
    return null;
  }
}

/** How long the results wait for the quests a session completed, before they go on without them. */
const COMPLETED_WAIT_MS = 1500;

/** The quests and achievements a session completed, or null when working it out fails or takes too long. */
async function completedWithin(db: SqlDatabase, session: FinishedSession): Promise<Completed | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const late = new Promise<null>((resolve) => {
      timer = setTimeout(() => resolve(null), COMPLETED_WAIT_MS);
    });
    return await Promise.race([loadCompleted(db, session), late]);
  } catch (error) {
    console.error('The quests the session completed could not be worked out.', error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Runs an Aprender session or a Repaso (design/DESIGN.md §14): plans rounds from the session queue, introduces new
 * words, saves each first attempt through the session runner and ends on the results. The screen only renders the phase.
 * `initialPlan` is read once: changing it later starts nothing.
 */
export function useStudySession(db: SqlDatabase, initialPlan: SessionPlan): StudySession {
  const { fontScale } = useWindowDimensions();
  const [phase, setPhase] = useState<StudyPhase>({ kind: 'loading' });
  const [session, setSession] = useState<SessionState>(() => startSession([]));
  const [newWordAudio, setNewWordAudio] = useState(true);
  const [plan] = useState(initialPlan);
  const live = useRef<Live>({
    runner: null,
    session: startSession([]),
    words: new Map(),
    wordProgress: new Map(),
    others: [],
    allWords: [],
    introduced: new Set(),
    listening: true,
    firstAnswers: new Map(),
    practiceOnly: new Set(),
    skyBefore: null,
    saving: Promise.resolve(),
    roundNumber: 0,
  });

  const fail = useCallback((error: unknown) => {
    console.error('The session could not continue.', error);
    setPhase({ kind: 'failed' });
  }, []);

  const finish = useCallback(async () => {
    const state = live.current;
    // At once, before anything is worked out: working it out takes a moment, longest on a mid-range phone.
    setPhase({ kind: 'finishing' });
    // Recorded before the results appear, since they say what it did for the day. Every answer is already saved by now;
    // if this fails the results still show.
    let recorded: FinishedSession | null = null;
    try {
      recorded = (await state.runner?.finish(state.session)) ?? null;
    } catch (error) {
      console.error('The finished session could not be recorded.', error);
    }
    const asked = [...state.firstAnswers.keys()];
    // The day it counted for, the sky and the quests it completed do not depend on each other, so they are worked out
    // together. A screen of its own comes before the summary when a session completed something.
    const [day, read, completed] = await Promise.all([
      recorded === null ? null : dayWithin(db, recorded),
      state.skyBefore === null ? null : readSky(db),
      recorded === null ? null : completedWithin(db, recorded),
    ]);
    // A Repaso has no part being studied: with nothing brightened, it shows the part of the first word it asked.
    const skyAfter = read !== null && plan.kind === 'repaso' ? focusOnWord(read, asked[0]) : read;
    const summary =
      state.skyBefore === null || skyAfter === null ? null : summarizeSession(state.skyBefore, skyAfter, asked);
    const results: StudyPhase = {
      kind: 'results',
      answers: { total: asked.length, correct: [...state.firstAnswers.values()].filter(Boolean).length },
      summary,
      day,
      practiceOnly: asked.some((wordId) => state.practiceOnly.has(wordId)),
      completed,
    };
    setPhase(results);
    // A streak milestone has its own, brighter phrase; either way there is one haptic.
    giveFeedback(day?.streak.kind === 'milestone' ? 'milestone' : 'sessionComplete');
    // The signed-in learner's answers and session go up. Nothing here waits for it.
    requestSync();
    requestReminders();
  }, [db, plan]);

  const advance = useCallback(() => {
    const state = live.current;
    if (isSessionComplete(state.session)) {
      finish().catch(fail);
      return;
    }
    const games = state.listening ? GAMES : GAMES.filter((game) => !game.needsListening);
    const plan = planRound(games, state.session, state.words, state.others, state.introduced, {
      fontScale,
      progress: state.wordProgress,
      allWords: state.allWords,
    });
    plan.intro.forEach((word) => state.introduced.add(word.id));
    state.roundNumber += 1;
    const [card, ...remaining] = plan.intro;
    setPhase(
      card === undefined
        ? { kind: 'play', round: plan.round, roundNumber: state.roundNumber }
        : { kind: 'intro', card, remaining, round: plan.round, roundNumber: state.roundNumber },
    );
  }, [fontScale, finish, fail]);

  // Callers show the loading phase first; the first session starts in it.
  const start = useCallback(async () => {
    const state = live.current;
    state.runner ??= await openSessionRunner({ db, now: () => new Date() });
    const next = await state.runner.begin(plan);
    if (next.queue.length === 0) {
      setPhase({ kind: 'empty' });
      return;
    }
    const ids = next.queue.map((item) => item.wordId);
    const [words, wordProgress, allWords, preferences] = await Promise.all([
      getWords(db, ids),
      loadWordProgress(db, ids, LISTENING_EXERCISES),
      listAllWords(db),
      loadPreferences(db),
    ]);
    state.session = next;
    state.words = words;
    state.wordProgress = wordProgress;
    state.allWords = allWords;
    state.others = distractorPool(allWords, new Set(ids), OTHERS_PER_KIND);
    state.firstAnswers = new Map();
    state.practiceOnly = new Set(next.queue.filter((item) => item.purpose === 'unrated' && item.round === undefined).map((item) => item.wordId));
    state.listening = preferences.listeningGames;
    setNewWordAudio(preferences.newWordAudio);
    state.skyBefore = await readSky(db);
    // A session reached without passing Home still has its results' history worked out while it is played.
    warmQuestHistory(db);
    setSession(next);
    advance();
  }, [db, plan, advance]);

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
    onCannotListen: () => {
      if (phase.kind !== 'play') return;
      const state = live.current;
      state.listening = false;
      state.session = phase.round.wordIds.reduce(deferItem, state.session);
      setSession(state.session);
      advance();
    },
    newWordAudio,
    restart: () => {
      setPhase({ kind: 'loading' });
      start().catch(fail);
    },
  };
}
