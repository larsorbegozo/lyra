// What a timed run can be played as (design/DESIGN.md §14, Contrarreloj), as plain data. Not the game registry: the
// session runner must never choose a timed format. The Recarga clock joins when it is built.

import type { ParseKeys } from 'i18next';

import type { ClockRules, TimedClock } from '@/core/contrarreloj';

/** The one-minute clock: nothing an answer does moves it. */
export const RUN_CLOCK: { clock: TimedClock; rules: ClockRules } = {
  clock: 'fixed-60',
  rules: { startMs: 60_000, capMs: 60_000, gainMs: 0, lossMs: 0 },
};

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
}

export const RUN_FORMATS: Record<RunFormatId, RunFormat> = {
  'yes-no': {
    id: 'yes-no',
    exerciseType: 'contrarreloj-yes-no',
    title: 'contrarreloj.yesNo',
    line: 'contrarreloj.yesNoLine',
  },
  choose: {
    id: 'choose',
    exerciseType: 'contrarreloj-choose',
    title: 'contrarreloj.choose',
    line: 'contrarreloj.chooseLine',
  },
  match: { id: 'match', exerciseType: 'contrarreloj-match', title: 'contrarreloj.match', line: 'contrarreloj.matchLine' },
};

/** The format a route or a stored choice names, or the first one. */
export const formatOf = (id: unknown): RunFormat =>
  RUN_FORMATS[RUN_FORMAT_IDS.find((candidate) => candidate === id) ?? 'yes-no'];

/** Taught words needed to play: fewer would repeat too soon. */
export const MIN_RUN_WORDS = 10;
