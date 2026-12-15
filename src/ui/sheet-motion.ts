import { Easing, withTiming } from 'react-native-reanimated';
import type { EntryAnimationsValues, ExitAnimationsValues, LayoutAnimation } from 'react-native-reanimated';

import { duration, ease, exitDurationShare, space } from './theme';

/** How far a sheet starts small and low: it settles into its place instead of travelling to it. */
export const SETTLE_SCALE = 0.96;
const SETTLE_LIFT = space.s2;

/**
 * A sheet or panel arriving (design/DESIGN.md §6): it fades in from a little smaller and lower, anchored at its bottom
 * edge, and settles on `easeEnter`. It never crosses the screen, so the screen below stays still.
 */
export function settleIn(_values: EntryAnimationsValues): LayoutAnimation {
  'worklet';
  const timing = { duration: duration.base, easing: Easing.bezier(...ease.enter) };
  return {
    initialValues: { opacity: 0, transform: [{ translateY: SETTLE_LIFT }, { scale: SETTLE_SCALE }] },
    animations: {
      opacity: withTiming(1, timing),
      transform: [{ translateY: withTiming(0, timing) }, { scale: withTiming(1, timing) }],
    },
  };
}

/** The way out: quicker, back to a little smaller, fading. */
export function settleOut(_values: ExitAnimationsValues): LayoutAnimation {
  'worklet';
  const timing = { duration: Math.round(duration.base * exitDurationShare), easing: Easing.bezier(...ease.exit) };
  return {
    initialValues: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
    animations: {
      opacity: withTiming(0, timing),
      transform: [{ translateY: withTiming(SETTLE_LIFT, timing) }, { scale: withTiming(SETTLE_SCALE, timing) }],
    },
  };
}
