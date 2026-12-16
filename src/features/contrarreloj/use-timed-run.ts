import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, PixelRatio } from 'react-native';

import { endAfterAnswer } from '@/core/contrarreloj';
import type { ClockRules, TimedClock } from '@/core/contrarreloj';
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
import type { BoardAnswer } from '../games/game';
import { clockRules } from './formats';
import type { RunFormat } from './formats';
import { planCard } from './plan-card';
import type { Card } from './plan-card';
import { loadRecords, loadRunWords, openRunStore, runCategory } from './run-data';
import type { RunStore, RunWords } from './run-data';

/** The start count: 3, 2, 1, and then 0, which is "¡Ya!". */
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
  /** `unsaved`: what failed was storing an answer. */
  | { kind: 'failed'; unsaved: boolean }
  | { kind: 'countdown'; count: number }
  | {
      kind: 'playing';
      card: Card;
      /** Counts the cards shown, so each is drawn anew. */
      number: number;
      score: number;
      /** Right answers in a row: a feeling only, never part of the score. */
      combo: number;
      endsAtMs: number;
      /** What the last answer did to the clock, in whole seconds, and which answer it was. Null when nothing. */
      change: { seconds: number; answer: number } | null;
    }
  | RunResults;

/** What one run keeps between renders. */
interface Live {
  store: RunStore;
  words: RunWords;
  rules: ClockRules;
  card: Card;
  /** The words of the run's order used by the cards before this one, and how many cards were shown. */
  position: number;
  number: number;
  combo: number;
  answers: number;
  change: { seconds: number; answer: number } | null;
  startedAt: number | null;
  endsAtMs: number;
  /** Until when a wrong answer that emptied the clock keeps the run open, so its right translation can be read. */
  holdUntilMs: number;
  score: number;
  ended: boolean;
  /** Answers are saved one after another, in the order they were given. */
  saving: Promise<void>;
}

/**
 * Runs one Contrarreloj run (design/DESIGN.md §14): the start count, the cards against the clock, and the results. Every
 * answer is saved as it is given. The screen only renders the phase. While `held` (the intro), it loads but does not count.
 */
export function useTimedRun(db: SqlDatabase, format: RunFormat, timed: TimedClock, held = false) {
  const [phase, setPhase] = useState<RunPhase>({ kind: 'loading' });
  /** Which run this screen is on: "Otra vez" starts the next. */
  const [attempt, setAttempt] = useState(0);
  const live = useRef<Live | null>(null);

  const failAs = useCallback((unsaved: boolean, error: unknown) => {
    console.error('The timed run could not continue.', error);
    if (live.current !== null) live.current.ended = true;
    // The first failure is the cause: what was waiting on it fails after it.
    setPhase((now) => (now.kind === 'failed' ? now : { kind: 'failed', unsaved }));
  }, []);
  const fail = useCallback((error: unknown) => failAs(false, error), [failAs]);

  useEffect(() => {
    let wanted = true;
    const load = async () => {
      const words = await loadRunWords(db, new Date());
      if (words === null) {
        if (wanted) setPhase({ kind: 'locked' });
        return;
      }
      const store = await openRunStore({ db, now: () => new Date(), run: { clock: timed, exerciseType: format.exerciseType }, words });
      if (!wanted) return;
      live.current = {
        store,
        words,
        rules: clockRules(timed, format),
        card: planCard[format.id]({ seed: store.id, words, position: 0, fontScale: PixelRatio.getFontScale() }),
        position: 0,
        number: 0,
        combo: 0,
        answers: 0,
        change: null,
        startedAt: null,
        endsAtMs: 0,
        holdUntilMs: 0,
        score: 0,
        ended: false,
        saving: Promise.resolve(),
      };
      setPhase({ kind: 'countdown', count: COUNT_FROM });
    };
    load().catch(fail);
    return () => {
      wanted = false;
      live.current = null;
    };
  }, [db, format, timed, attempt, fail]);

  /** Ends the run, once: by the clock (`finished`) or because the learner closed it or left the app. */
  const end = useCallback(
    async (finished: boolean) => {
      const run = live.current;
      if (run === null || run.ended) return;
      run.ended = true;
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
            [previousRecord] = await loadRecords(db, [runCategory(timed, format, run.words)], session.id);
            // A run's answers are unrated, so it never reaches the daily goal: only its streak is shown.
            day = await loadDayResult(db, session);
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
    [db, format, timed],
  );

  /** Shows the card waiting in `live`. */
  const show = useCallback(() => {
    const run = live.current;
    if (run === null || run.ended) return;
    const { card, number, score, combo, endsAtMs, change } = run;
    setPhase({ kind: 'playing', card, number, score, combo, endsAtMs, change });
  }, []);

  const count = phase.kind === 'countdown' ? phase.count : null;
  useEffect(() => {
    // Held behind the intro, the run is loaded but its count has not started.
    if (count === null || held) return;
    const timer = setTimeout(() => {
      const run = live.current;
      if (run === null) return;
      if (count > 0) {
        setPhase({ kind: 'countdown', count: count - 1 });
        return;
      }
      run.startedAt = clock();
      run.endsAtMs = run.startedAt + run.rules.startMs;
      show();
    }, count === 0 ? duration.countGo : duration.countStep);
    return () => clearTimeout(timer);
  }, [count, show, held]);

  const endsAtMs = phase.kind === 'playing' ? phase.endsAtMs : null;
  useEffect(() => {
    if (endsAtMs === null) return;
    // `answer` sets holdUntilMs and endsAtMs together before this effect re-runs, so the ref is never stale here.
    const closesAtMs = Math.max(endsAtMs, live.current?.holdUntilMs ?? 0);
    const timer = setTimeout(() => void end(true).catch(fail), Math.max(0, closesAtMs - clock()));
    return () => clearTimeout(timer);
  }, [endsAtMs, end, fail]);

  // A run is never paused: leaving the app ends it.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') end(false).catch(fail);
    });
    return () => subscription.remove();
  }, [end, fail]);

  /** Stores one word's answer. A card gives its own feedback and says when the next one is due. */
  const answer = (given: BoardAnswer) => {
    const run = live.current;
    if (run === null || run.ended) return;
    const now = clock();
    // The timer may be a moment late: an answer after the clock reached 0 is not stored.
    if (now >= run.endsAtMs) {
      end(true).catch(fail);
      return;
    }
    run.saving = run.saving.then(() => run.store.submit(given, new Date(now)));
    run.saving.catch((error: unknown) => failAs(true, error));
    if (given.correct) run.score += 1;
    run.combo = given.correct ? run.combo + 1 : 0;
    run.answers += 1;
    const endsBefore = run.endsAtMs;
    run.endsAtMs = endAfterAnswer(run.rules, endsBefore, { answeredAtMs: now, correct: given.correct });
    // Only a wrong answer can empty the clock; it still shows its right translation (the card's own pause) before the end.
    run.holdUntilMs = run.endsAtMs <= now ? now + duration.answerWrong : 0;
    const seconds = Math.round((run.endsAtMs - endsBefore) / 1000);
    run.change = seconds === 0 ? null : { seconds, answer: run.answers };
    const { score, combo, endsAtMs, change } = run;
    setPhase((shown) => (shown.kind === 'playing' ? { ...shown, score, combo, endsAtMs, change } : shown));
  };

  const next = () => {
    const run = live.current;
    if (run === null || run.ended) return;
    if (clock() >= run.endsAtMs) {
      end(true).catch(fail);
      return;
    }
    run.position += run.card.size;
    run.number += 1;
    run.card = planCard[format.id]({ seed: run.store.id, words: run.words, position: run.position, fontScale: PixelRatio.getFontScale() });
    show();
  };

  /** Closes the run early. */
  const stop = useCallback(() => void end(false).catch(fail), [end, fail]);

  return {
    phase,
    answer,
    next,
    stop,
    restart: () => {
      setPhase({ kind: 'loading' });
      setAttempt((previous) => previous + 1);
    },
  };
}
