import { syncProgress } from './sync-progress';
import type { SyncProgressStore } from './sync-progress';

/** A first pass that ends within this long is never shown (design/DESIGN.md §14, Recuperando tu progreso): no flash. */
export const RESTORE_QUICK_MS = 400;

/**
 * Whether the screen that brings progress back is worth showing for the pass that follows a sign-in: not when the pass
 * ends within `quickMs` carrying everything, always when it stopped partway (the learner should know) or takes longer.
 */
export function restoreIsWorthShowing(
  progress: Pick<SyncProgressStore, 'get' | 'subscribe'> = syncProgress,
  quickMs: number = RESTORE_QUICK_MS,
): Promise<boolean> {
  return new Promise((resolve) => {
    let stop = () => {};
    const timer = setTimeout(() => settle(true), quickMs);
    function settle(show: boolean) {
      clearTimeout(timer);
      stop();
      resolve(show);
    }
    const look = () => {
      const { status } = progress.get();
      if (status === 'done') settle(false);
      else if (status === 'failed') settle(true);
    };
    stop = progress.subscribe(look);
    look();
  });
}

/** Called once a code signed someone in: opens the screen with `open` when `restoreIsWorthShowing` says so. */
export async function openRestoreWhenWorthShowing(open: () => void): Promise<void> {
  if (await restoreIsWorthShowing()) open();
}
