import { useCallback, useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';

/** How long, from one accepted touch, every other touch through the same gate is ignored. */
const SETTLE_MS = 700;

/**
 * Lets only one of a quick run of touches through (design/DESIGN.md §14, Session results). The screens of a finished
 * session each end in a button in the same place, so a second tap meant for a slow first one lands on the next screen's
 * button and skips it. The touches are compared by the moment the finger came down (the event's own time, on one clock),
 * not by when the app got round to handling them: a phone busy drawing the next screen handles a tap late, and the
 * handling time would tell nothing about how close the two taps were. A press with no touch behind it (a screen reader's
 * activation, a test) always goes through.
 */
export function usePressGate(settleMs: number = SETTLE_MS) {
  const lastTouch = useRef(Number.NEGATIVE_INFINITY);
  return useCallback(
    (action: () => void) => (event?: GestureResponderEvent) => {
      const at = event?.nativeEvent?.timestamp;
      if (typeof at === 'number' && at > 0) {
        if (at - lastTouch.current < settleMs) return;
        lastTouch.current = at;
      }
      action();
    },
    [settleMs],
  );
}
