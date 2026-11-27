import { useEffect, useRef, useState } from 'react';

import { placementAnswer } from '@/core/learning';
import { placementStep } from '@/core/placement';
import type { PlacementProbe } from '@/core/placement';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
import { loadWordPackInfo, savePlacementAnswer } from '@/data/review-repository';
import { loadCheckWordIds } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { loadSky } from '@/features/constellation/load-sky';
import type { SkyChapter } from '@/features/constellation/sky';
import { clock } from '@/features/games/clock';
import { planMeaningRound } from '@/features/games/choose-meaning/round';
import type { MeaningRound } from '@/features/games/choose-meaning/round';
import { duration } from '@/ui/theme';

import { loadPlacementPack, recordPlacement } from './start-point';
import type { PlacementPack } from './start-point';

/** Stored on every event the test produces. Never renamed once shipped. */
const PLACEMENT_EXERCISE = 'placement-test';

export interface PlacementResult {
  /** Index of the start chapter in the teaching order. */
  startChapter: number;
  title: string;
  chapters: number;
  /** Words still to be checked: those before the start that were never studied. */
  wordsToCheck: number;
  /** The start chapter's stars, or undefined when the sky could not be read. */
  sky: SkyChapter | undefined;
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

async function resultFor(db: SqlDatabase, pack: PlacementPack, startChapter: number): Promise<PlacementResult> {
  const chapter = pack.chapters[startChapter];
  // The sky only decorates the result, so a sky that cannot be read costs the constellation, not the placement.
  const [sky, checks] = await Promise.all([
    loadSky(db).catch((error: unknown) => {
      console.error('The sky could not be read for the placement result.', error);
      return null;
    }),
    loadCheckWordIds(db),
  ]);
  return {
    startChapter,
    title: chapter.title,
    chapters: pack.chapters.length,
    wordsToCheck: checks.size,
    sky: sky?.chapters.find((candidate) => candidate.entries[0]?.word.chapterId === chapter.id),
  };
}

/**
 * Runs the placement test (design/DESIGN.md §14, "Prueba de nivel"). Every answer is stored as an unrated review event
 * before the next word shows; nothing is taught. When the estimator is done, the start point is recorded and `onPlaced`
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
        const step = placementStep(pack.chapters, []);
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
    await savePlacementAnswer(db, placementAnswer(result, { eventId, at, localDate: localDateOf(at), deviceId, ...info }));
    probes.push({ wordId, correct, optionCount: item.options.length });

    const step = placementStep(pack.chapters, probes);
    // A beat for the tap to be seen before the screen changes.
    await pause(duration.fast);
    if (!live.current.open) return;
    if (!step.done) {
      ask(pack, step.nextWordId);
      return;
    }
    await recordPlacement(db, pack, pack.chapters[step.startChapter].id, 'test', new Date());
    onPlaced();
    setState({ kind: 'result', result: await resultFor(db, pack, step.startChapter) });
  };

  const answer = (optionWordId: string | null) => {
    if (state.kind !== 'asking' || live.current.busy) return;
    live.current.busy = true;
    setState({ ...state, chosen: optionWordId });
    store(state.item, optionWordId).catch(fail);
  };

  return { state, answer };
}
