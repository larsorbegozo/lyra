import { useEffect, useRef, useState } from 'react';

import { unratedAnswer } from '@/core/learning';
import { PLACEMENT_EXERCISE, placementStep } from '@/core/placement';
import type { PlacementProbe } from '@/core/placement';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { loadWordPackInfo, saveUnratedAnswer } from '@/data/review-repository';
import { loadCheckWordIds } from '@/data/session-candidates';
import { loadCamino } from '@/features/camino/load-camino';
import type { SqlDatabase } from '@/data/sql-database';
import { clock } from '@/features/games/clock';
import { planMeaningRound } from '@/features/games/choose-meaning/round';
import type { MeaningRound } from '@/features/games/choose-meaning/round';
import { duration } from '@/ui/theme';

import { loadPlacementPack, recordPlacement } from './start-point';
import type { PlacementPack } from './start-point';
import { startShown } from './start-shown';
import type { StartShown } from './start-shown';

export interface PlacementResult {
  /** Index of the start part in the teaching order; 0 means from the beginning. */
  startPart: number;
  /** Parts this result opened. */
  opened: number;
  /** Words still to be checked: those of parts a test opened that were never studied. */
  wordsToCheck: number;
  /** The start part as the path draws it, null when there is no path to draw. */
  start: StartShown | null;
}

export type PlacementState =
  | { kind: 'loading' }
  | { kind: 'failed' }
  | { kind: 'asking'; item: MeaningRound; answered: number; chosen: string | null }
  | { kind: 'result'; result: PlacementResult };

export interface PlacementTest {
  state: PlacementState;
  /** The learner's pick for the current word: an option's word id, or null for "I don't know". */
  answer: (optionWordId: string | null) => void;
}

/** What a test keeps between renders. Never rendered. */
interface Live {
  pack: PlacementPack | null;
  probes: PlacementProbe[];
  shownAt: number;
  /** An answer is being stored, so taps are ignored. */
  busy: boolean;
  /** False once the learner left the test: nothing is placed after that. */
  open: boolean;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Runs the placement test (design/DESIGN.md §14, "Prueba de nivel"). Every answer is stored as an unrated review event
 * before the next word shows; nothing is taught. When the estimator is done, the result is recorded and `onPlaced`
 * is called. Leaving before that places nothing.
 */
export function usePlacementTest(db: SqlDatabase, onPlaced: () => void): PlacementTest {
  const [state, setState] = useState<PlacementState>({ kind: 'loading' });
  const live = useRef<Live>({ pack: null, probes: [], shownAt: 0, busy: false, open: true });

  const fail = (error: unknown) => {
    console.error('The placement test could not continue.', error);
    setState({ kind: 'failed' });
  };

  const ask = (pack: PlacementPack, wordId: string) => {
    const word = pack.words.find((candidate) => candidate.id === wordId);
    if (word === undefined) throw new Error(`The placement test asked for "${wordId}", which is not in the pack.`);
    const others = pack.words.filter((candidate) => candidate.id !== wordId);
    live.current.shownAt = clock();
    live.current.busy = false;
    setState({ kind: 'asking', item: planMeaningRound(word, others), answered: live.current.probes.length, chosen: null });
  };

  useEffect(() => {
    const test = live.current;
    test.open = true;
    loadPlacementPack(db).then(
      (pack) => {
        if (!test.open) return;
        test.pack = pack;
        const step = placementStep(pack.parts, []);
        if (!step.done) ask(pack, step.nextWordId);
      },
      (error: unknown) => {
        if (test.open) fail(error);
      },
    );
    return () => {
      test.open = false;
    };
    // The test starts once; `ask` and `fail` only set state.
  }, [db]);

  const store = async (item: MeaningRound, optionWordId: string | null) => {
    const { pack, probes, shownAt } = live.current;
    if (pack === null) return;
    const at = new Date();
    const wordId = item.word.id;
    const correct = optionWordId === wordId;
    const [eventId, deviceId, info] = await Promise.all([newId(db, at), getDeviceId(db, at), loadWordPackInfo(db, wordId)]);
    const result = {
      wordId,
      exerciseType: PLACEMENT_EXERCISE,
      recallKind: 'recognition' as const,
      correct,
      hintsUsed: 0,
      responseTimeMs: clock() - shownAt,
    };
    await saveUnratedAnswer(db, unratedAnswer(result, { eventId, at, localDate: localDateOf(at), deviceId, ...info }));
    probes.push({ wordId, correct, optionCount: item.options.length });

    const step = placementStep(pack.parts, probes);
    // A beat for the tap to be seen before the screen changes.
    await pause(duration.fast);
    if (!live.current.open) return;
    if (!step.done) {
      ask(pack, step.nextWordId);
      return;
    }
    const opened = await recordPlacement(db, pack, step.startPart, new Date());
    onPlaced();
    const [checks, camino] = await Promise.all([loadCheckWordIds(db), loadCamino(db)]);
    const start = camino === null ? null : startShown(camino, pack.parts[step.startPart]!.id);
    setState({ kind: 'result', result: { startPart: step.startPart, opened, wordsToCheck: checks.size, start } });
  };

  const answer = (optionWordId: string | null) => {
    if (state.kind !== 'asking' || live.current.busy) return;
    live.current.busy = true;
    setState({ ...state, chosen: optionWordId });
    store(state.item, optionWordId).catch(fail);
  };

  return { state, answer };
}
