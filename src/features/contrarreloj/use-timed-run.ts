import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { Completed } from '@/core/quests';
import type { FinishedSession } from '@/core/session';
import type { SqlDatabase } from '@/data/sql-database';
import { loadCompleted } from '@/features/quests/load-completed';
import { requestReminders } from '@/features/reminders/request-reminders';
import { requestSync } from '@/features/sync/syncer';
import { giveFeedback } from '@/ui/feedback';
import { duration } from '@/ui/theme';

import { clock } from '../games/clock';
import { loadDayResult } from '../games/day-result';
import type { DayResult } from '../games/day-result';
import { YES_NO_RUN } from './formats';
import { yesNoQuestion } from './question';
import type { YesNoQuestion } from './question';
import { loadRecord, loadRunWords, openRunStore, runCategory } from './run-data';
import type { RunStore, RunWords } from './run-data';

/** The start count: 3, 2, 1. */
const COUNT_FROM = 3;

export interface RunResults {
  kind: 'results';
  score: number;
  /** The clock ran out. A run closed or left early sets no record and does not count. */
  finished: boolean;
  /** The best score before this run, null when there was none, undefined when unknown (not finished or unreadable). */
  previousRecord: number | null | undefined;
  /** Null when the run was not recorded or could not be read back. */
  day: DayResult | null;
  completed: Completed | null;
}

export type RunPhase =
  | { kind: 'loading' }
  | { kind: 'locked' }
  | { kind: 'failed' }
  | { kind: 'countdown'; count: number }
  | {
      kind: 'playing';
      question: YesNoQuestion;
      /** What the learner said about the question shown, or null while it waits. */
      said: boolean | null;
      score: number;
      /** Right answers in a row: a feeling only, never part of the score. */
      combo: number;
      endsAtMs: number;
    }
  | RunResults;

/** What one run keeps between renders. */
interface Live {
  store: RunStore;
  words: RunWords;
  question: YesNoQuestion;
  askedAt: number;
  /** The question shown already has its answer. */
  answered: boolean;
  startedAt: number | null;
  endsAtMs: number;
  score: number;
  ended: boolean;
  /** Answers are saved one after another, in the order they were given. */
  saving: Promise<void>;
  next: ReturnType<typeof setTimeout> | undefined;
}

/**
 * Runs one Contrarreloj run (design/DESIGN.md §14): the start count, the cards against the clock, and the results. Every
 * answer is saved as it is given. The screen only renders the phase.
 */
export function useTimedRun(db: SqlDatabase) {
  const [phase, setPhase] = useState<RunPhase>({ kind: 'loading' });
  /** Which run this screen is on: "Otra vez" starts the next. */
  const [attempt, setAttempt] = useState(0);
  const live = useRef<Live | null>(null);

  const fail = useCallback((error: unknown) => {
    console.error('The timed run could not continue.', error);
    if (live.current !== null) live.current.ended = true;
    setPhase({ kind: 'failed' });
  }, []);

  useEffect(() => {
    let wanted = true;
    const load = async () => {
      const words = await loadRunWords(db, new Date());
      if (words === null) {
        if (wanted) setPhase({ kind: 'locked' });
        return;
      }
      const store = await openRunStore({ db, now: () => new Date(), run: YES_NO_RUN, words });
      if (!wanted) return;
      live.current = {
        store,
        words,
        question: yesNoQuestion(store.id, words.words, words.others, 0),
        askedAt: 0,
        answered: false,
        startedAt: null,
        endsAtMs: 0,
        score: 0,
        ended: false,
        saving: Promise.resolve(),
        next: undefined,
      };
      setPhase({ kind: 'countdown', count: COUNT_FROM });
    };
    load().catch(fail);
    return () => {
      wanted = false;
      clearTimeout(live.current?.next);
      live.current = null;
    };
  }, [db, attempt, fail]);

  /** Ends the run, once: by the clock (`finished`) or because the learner closed it or left the app. */
  const end = useCallback(
    async (finished: boolean) => {
      const run = live.current;
      if (run === null || run.ended) return;
      run.ended = true;
      clearTimeout(run.next);
      await run.saving;

      let session: FinishedSession | null = null;
      let day: DayResult | null = null;
      /** Undefined when it could not be read, so no record is claimed. */
      let previousRecord: number | null | undefined;
      if (finished && run.startedAt !== null) {
        // The answers are saved already; if recording the run fails, the results still show.
        // Recorded first, so that nothing read back afterwards can keep the run from counting.
        try {
          session = await run.store.finish(new Date(run.startedAt));
          if (session !== null) {
            previousRecord = await loadRecord(db, runCategory(run.words), session.id);
            // A run's answers are unrated, so it never reaches the daily goal: only its streak is shown.
            day = { ...(await loadDayResult(db, session)), goalReached: false };
          }
        } catch (error) {
          console.error('The finished run could not be recorded or read back.', error);
        }
      }
      if (live.current !== run) return;
      const results: RunResults = {
        kind: 'results',
        score: run.score,
        finished: session !== null,
        previousRecord,
        day,
        completed: null,
      };
      setPhase(results);
      if (session !== null) giveFeedback(day?.streak.kind === 'milestone' ? 'milestone' : 'sessionComplete');
      requestSync();
      if (session === null) return;
      requestReminders();
      try {
        const completed = await loadCompleted(db, session);
        setPhase((now) => (now === results ? { ...results, completed } : now));
      } catch (error) {
        console.error('The quests the run completed could not be worked out.', error);
      }
    },
    [db],
  );

  /** Shows the question waiting in `live`. */
  const ask = useCallback((combo: number) => {
    const run = live.current;
    if (run === null || run.ended) return;
    run.askedAt = clock();
    run.answered = false;
    setPhase({ kind: 'playing', question: run.question, said: null, score: run.score, combo, endsAtMs: run.endsAtMs });
  }, []);

  const count = phase.kind === 'countdown' ? phase.count : null;
  useEffect(() => {
    if (count === null) return;
    const timer = setTimeout(() => {
      const run = live.current;
      if (run === null) return;
      if (count > 1) {
        setPhase({ kind: 'countdown', count: count - 1 });
        return;
      }
      run.startedAt = clock();
      run.endsAtMs = run.startedAt + YES_NO_RUN.rules.startMs;
      ask(0);
    }, duration.countStep);
    return () => clearTimeout(timer);
  }, [count, ask]);

  const endsAtMs = phase.kind === 'playing' ? phase.endsAtMs : null;
  useEffect(() => {
    if (endsAtMs === null) return;
    const timer = setTimeout(() => void end(true).catch(fail), Math.max(0, endsAtMs - clock()));
    return () => clearTimeout(timer);
  }, [endsAtMs, end, fail]);

  // A run is never paused: leaving the app ends it.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') end(false).catch(fail);
    });
    return () => subscription.remove();
  }, [end, fail]);

  const answer = (saidYes: boolean) => {
    const run = live.current;
    if (phase.kind !== 'playing' || run === null || run.ended || run.answered) return;
    const now = clock();
    // The timer may be a moment late: an answer after the clock reached 0 is not stored.
    if (now >= run.endsAtMs) {
      end(true).catch(fail);
      return;
    }
    run.answered = true;
    const { question } = run;
    const correct = saidYes === question.isRight;
    const stored = { wordId: question.word.id, correct, responseTimeMs: now - run.askedAt };
    run.saving = run.saving.then(() => run.store.submit(stored));
    run.saving.catch(fail);
    if (correct) run.score += 1;
    const combo = correct ? phase.combo + 1 : 0;
    giveFeedback(correct ? 'correct' : 'wrong');
    setPhase({ ...phase, said: saidYes, score: run.score, combo });
    run.next = setTimeout(
      () => {
        run.question = yesNoQuestion(run.store.id, run.words.words, run.words.others, question.index + 1);
        ask(combo);
      },
      correct ? duration.answerRight : duration.answerWrong,
    );
  };

  /** Closes the run early. */
  const stop = useCallback(() => void end(false).catch(fail), [end, fail]);

  return {
    phase,
    answer,
    stop,
    restart: () => {
      setPhase({ kind: 'loading' });
      setAttempt((previous) => previous + 1);
    },
  };
}
