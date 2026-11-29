// What a timed run can be played as (design/DESIGN.md §14, Contrarreloj). Not the game registry: the session runner must
// never choose a timed format. Elige entre 4, Une las parejas and the Recarga clock join when they are built.

import type { ClockRules, TimedClock } from '@/core/contrarreloj';

/** The one-minute clock: nothing an answer does moves it. */
const MINUTE: ClockRules = { startMs: 60_000, capMs: 60_000, gainMs: 0, lossMs: 0 };

export const YES_NO_RUN: { exerciseType: string; clock: TimedClock; rules: ClockRules } = {
  /** Stored on every answer and finished run. Never renamed once shipped. */
  exerciseType: 'contrarreloj-yes-no',
  clock: 'fixed-60',
  rules: MINUTE,
};

/** Taught words needed to play: fewer would repeat too soon. */
export const MIN_RUN_WORDS = 10;
