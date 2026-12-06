import { useEffect, useRef, useState } from 'react';

import { duration } from '@/ui/theme';

/** What Home has counted today: study answers given and sessions finished. */
export interface DayProgress {
  answered: number;
  finished: number;
}

/** How Lyra reacts to what happened since the last look: she celebrates a finished session and is sad about one left early. */
export type Aftermath = 'finished' | 'exited';

/**
 * What happened between two looks. More answers and a new finished session: the learner finished one. More answers and no
 * new finished session: they left one early (`study_sessions` only gets a row when a session finishes). No more answers, or
 * no look before this one: nothing, so a session left before the first answer, or opening the app, changes nothing.
 */
export function aftermathOf(before: DayProgress | null, now: DayProgress | null): Aftermath | null {
  if (before === null || now === null || now.answered <= before.answered) return null;
  return now.finished > before.finished ? 'finished' : 'exited';
}

const HOLD = { finished: duration.lyraCelebrates, exited: duration.lyraSad } as const;

/**
 * Which aftermath Lyra is showing now, for as long as it lasts (`duration.lyraCelebrates` or `duration.lyraSad`), then
 * `null`. Home reads the counts again when it comes back into focus; opening the app never reacts, the first read only
 * becomes the one to compare with. `cycle` counts the reactions, so the line she says afterwards can change each time.
 */
export function useSessionAftermath(progress: DayProgress | null): { aftermath: Aftermath | null; cycle: number } {
  const [state, setState] = useState<{ aftermath: Aftermath | null; cycle: number }>({ aftermath: null, cycle: 0 });
  const seen = useRef<DayProgress | null>(null);
  const answered = progress?.answered ?? null;
  const finished = progress?.finished ?? null;

  useEffect(() => {
    if (answered === null || finished === null) return;
    const now = { answered, finished };
    const aftermath = aftermathOf(seen.current, now);
    seen.current = now;
    if (aftermath === null) return;
    setState((last) => ({ aftermath, cycle: last.cycle + 1 }));
  }, [answered, finished]);

  const { aftermath, cycle } = state;
  useEffect(() => {
    if (aftermath === null) return;
    const timer = setTimeout(() => setState((last) => ({ ...last, aftermath: null })), HOLD[aftermath]);
    return () => clearTimeout(timer);
  }, [aftermath, cycle]);

  return state;
}
