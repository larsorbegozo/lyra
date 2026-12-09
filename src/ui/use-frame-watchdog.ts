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

  useFrameCallback((frame) => {
    if (!measuring) {
      // Off screen or inactive: the next time it shows, it gets its grace period again.
      const was = budget.value;
      if (was.stopped) stopped.set(false);
      if (was.stopped || was.grace < freshBudget().grace) budget.value = freshBudget();
      return;
    }
    const delta = frame.timeSincePreviousFrame;
    if (delta === null) return;
    const next = stepBudget(budget.value, delta);
    budget.value = next;
    if (stopped.value !== next.stopped) stopped.set(next.stopped);
  });

  return stopped;
}
