import { TIMED_CLOCKS } from '@/core/contrarreloj';
import type { TimedRun } from '@/core/contrarreloj';

/**
 * The three run columns of a `study_sessions` row, from this phone or the server, as a session's `run`: nothing for an
 * ordinary session (all absent). Throws when only some are set or the clock is unknown.
 */
export function timedRun(clock: unknown, format: unknown, seed: unknown): { run?: TimedRun } {
  if (clock == null && format == null && seed == null) return {};
  const known = TIMED_CLOCKS.find((candidate) => candidate === clock);
  if (known === undefined || typeof format !== 'string' || format === '' || typeof seed !== 'string' || seed === '') {
    throw new Error('A study session has an invalid timed run.');
  }
  return { run: { clock: known, format, seed } };
}
