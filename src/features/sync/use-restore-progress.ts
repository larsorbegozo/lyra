import { useEffect, useState, useSyncExternalStore } from 'react';

import { syncProgress } from './sync-progress';
import type { SyncProgress, SyncProgressStore, SyncStep } from './sync-progress';

/** Once shown, the screen stays at least this long, so a quick pass still reads (design/DESIGN.md §14). */
export const RESTORE_MIN_MS = 800;
/** After this long the learner can leave while the pass goes on. */
export const RESTORE_LEAVE_MS = 4000;

/** What the screen shows: the pass under way (at a step), or how it ended. */
export type RestoreView =
  | { phase: 'bringing'; step: SyncStep; restored: number }
  | { phase: 'done'; restored: number; sent: number }
  | { phase: 'failed'; offline: boolean };

type Ended = Extract<SyncProgress, { status: 'done' | 'failed' }>;

/**
 * The pass that follows a sign-in as the restore screen shows it. The first ending is kept: a later pass (the app
 * coming back to the foreground, a session ending) starts over in the store but never takes the screen back to
 * "bringing". The ending is held back until `minMs` after the screen opened.
 */
export function useRestoreProgress(
  store: Pick<SyncProgressStore, 'get' | 'subscribe'> = syncProgress,
  minMs: number = RESTORE_MIN_MS,
  leaveMs: number = RESTORE_LEAVE_MS,
): { view: RestoreView; canLeaveEarly: boolean } {
  const progress = useSyncExternalStore(store.subscribe, store.get);
  const [ended, setEnded] = useState<Ended | null>(null);
  const [minPassed, setMinPassed] = useState(false);
  const [leavePassed, setLeavePassed] = useState(false);

  // Kept as it is first seen (React's way of deriving state while rendering), so a later pass cannot undo it.
  if (ended === null && (progress.status === 'done' || progress.status === 'failed')) setEnded(progress);
  useEffect(() => {
    const minTimer = setTimeout(() => setMinPassed(true), minMs);
    const leaveTimer = setTimeout(() => setLeavePassed(true), leaveMs);
    return () => {
      clearTimeout(minTimer);
      clearTimeout(leaveTimer);
    };
  }, [minMs, leaveMs]);

  if (ended !== null && minPassed) {
    const view: RestoreView =
      ended.status === 'done' ? { phase: 'done', restored: ended.restored, sent: ended.sent } : { phase: 'failed', offline: ended.offline };
    return { view, canLeaveEarly: false };
  }
  const view: RestoreView =
    progress.status === 'running'
      ? { phase: 'bringing', step: progress.step, restored: progress.restored }
      : { phase: 'bringing', step: ended === null ? 'answers' : 'profile', restored: ended?.status === 'done' ? ended.restored : 0 };
  return { view, canLeaveEarly: leavePassed };
}
