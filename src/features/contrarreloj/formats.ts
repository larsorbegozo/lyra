// What a timed run can be played as (design/DESIGN.md §14, Contrarreloj), as plain data: the formats and the clocks. Not
// the game registry: the session runner must never choose a timed format.

import type { ParseKeys } from 'i18next';

import { TIMED_CLOCKS } from '@/core/contrarreloj';
import type { ClockRules, TimedClock } from '@/core/contrarreloj';

/** The one-minute clock: nothing an answer does moves it. */
const MINUTE: ClockRules = { startMs: 60_000, capMs: 60_000, gainMs: 0, lossMs: 0 };

/** Recarga: half a minute to start, never more than one; each format says what an answer wins and costs. */
const REFILL_START = { startMs: 30_000, capMs: 60_000 };

export const RUN_FORMAT_IDS = ['yes-no', 'choose', 'match'] as const;
export type RunFormatId = (typeof RUN_FORMAT_IDS)[number];

export interface RunFormat {
  /** For routes and the remembered choice. */
  id: RunFormatId;
  /** Stored on every answer and finished run. Never renamed once shipped. */
  exerciseType: string;
  title: ParseKeys;
  /** One line that says what the format asks. */
  line: ParseKeys;
  /** What a right and a wrong answer do to the Recarga clock. First values, to tune on the phone. */
  refill: Pick<ClockRules, 'gainMs' | 'lossMs'>;
}

export const RUN_FORMATS: Record<RunFormatId, RunFormat> = {
  'yes-no': {
    id: 'yes-no',
    exerciseType: 'contrarreloj-yes-no',
    title: 'contrarreloj.yesNo',
    line: 'contrarreloj.yesNoLine',
    refill: { gainMs: 1_000, lossMs: 3_000 },
  },
  choose: {
    id: 'choose',
    exerciseType: 'contrarreloj-choose',
    title: 'contrarreloj.choose',
    line: 'contrarreloj.chooseLine',
    refill: { gainMs: 2_000, lossMs: 3_000 },
  },
  // A wrong pair marks both its words, each costing this when it is matched.
  match: {
    id: 'match',
    exerciseType: 'contrarreloj-match',
    title: 'contrarreloj.match',
    line: 'contrarreloj.matchLine',
    refill: { gainMs: 2_000, lossMs: 1_000 },
  },
};

/** The format a route or a stored choice names, or the first one. */
export const formatOf = (id: unknown): RunFormat =>
  RUN_FORMATS[RUN_FORMAT_IDS.find((candidate) => candidate === id) ?? 'yes-no'];

/** The clock a route or a stored choice names, or the one-minute one. */
export const clockOf = (id: unknown): TimedClock => TIMED_CLOCKS.find((candidate) => candidate === id) ?? 'fixed-60';

export const clockRules = (clock: TimedClock, format: RunFormat): ClockRules =>
  clock === 'refill' ? { ...REFILL_START, ...format.refill } : MINUTE;

/** Taught words needed to play: fewer would repeat too soon. */
export const MIN_RUN_WORDS = 10;
