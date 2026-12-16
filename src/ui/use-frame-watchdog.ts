import { useEffect } from 'react';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { useAmbientInView, useAmbientScope } from './ambient-scope';
import { freshBudget, stepBudget } from './frame-budget';
import type { BudgetState } from './frame-budget';

/**
 * A flag that turns true once frames average slower than 22 ms over two seconds in a row while `active`, and goes
 * false again to retry after a few seconds (`frame-budget.ts`). Ambient and celebration animation read it and settle
 * on their final state instead of dropping frames. Inside an `AmbientScope` the flag is the screen's shared one, and
 * nothing is measured while the screen is not in view.
 */
export function useFrameWatchdog(active: boolean): SharedValue<boolean> {
  const scope = useAmbientScope();
  const own = useSharedValue(false);
  const stopped = scope?.stopped ?? own;
  const inView = useAmbientInView();
  const measuring = active && inView;
  const budget = useSharedValue<BudgetState>(freshBudget());

  // Off screen or in the background, the next time it shows it gets its grace period and its retries again. Not left to
  // the frame callback: no frames run while the app is in the background.
  useEffect(() => {
    if (measuring) return;
    if (budget.get().stopped) stopped.set(false);
    budget.set(freshBudget());
  }, [measuring, budget, stopped]);

  useFrameCallback((frame) => {
    if (!measuring) return;
    const delta = frame.timeSincePreviousFrame;
    if (delta === null) return;
    const next = stepBudget(budget.get(), delta);
    budget.set(next);
    if (stopped.value !== next.stopped) stopped.set(next.stopped);
  });

  return stopped;
}
