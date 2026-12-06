import { useEffect, useRef, useState } from 'react';

import { duration } from '@/ui/theme';

/** A session was finished since the last look: more answers today than before. `null` is "not read yet". */
export function answeredMore(before: number | null, now: number | null): boolean {
  return before !== null && now !== null && now > before;
}

/**
 * True for `duration.lyraCelebrates` after the learner finishes a session while Home is mounted (Home reads the count again
 * when it comes back into focus), then false until the next one. Opening the app never celebrates: the first count
 * read only becomes the one to beat. `cycle` counts the celebrations, so the line she says afterwards can change each time.
 */
export function useCelebration(answered: number | null): { celebrating: boolean; cycle: number } {
  const [state, setState] = useState({ celebrating: false, cycle: 0 });
  const seen = useRef<number | null>(null);

  useEffect(() => {
    if (answered === null) return;
    const more = answeredMore(seen.current, answered);
    seen.current = answered;
    if (!more) return;
    setState((now) => ({ celebrating: true, cycle: now.cycle + 1 }));
  }, [answered]);

  useEffect(() => {
    if (!state.celebrating) return;
    const timer = setTimeout(() => setState((now) => ({ ...now, celebrating: false })), duration.lyraCelebrates);
    return () => clearTimeout(timer);
  }, [state.celebrating, state.cycle]);

  return state;
}
