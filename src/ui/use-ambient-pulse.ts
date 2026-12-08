import { useEffect } from 'react';
import {
  cancelAnimation,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { useAmbientInView } from './ambient-scope';
import { useFrameWatchdog } from './use-frame-watchdog';

export const PULSE_LOW = 0.45;
const PULSE_HALF_MS = 1100;

/**
 * A value that pulses between 1 and `PULSE_LOW` while `active` (the stars that are due, or a few twinkling in a night
 * sky) while their screen is in view (`AmbientScope`). It stays still with reduce
 * motion, and stops by itself if the phone cannot keep 45 fps (the stars then hold full strength).
 */
export function useAmbientPulse(active: boolean) {
  const pulse = usePulse(active);
  const stopped = useFrameWatchdog(active);
  // Once stopped the stars hold full strength, so nothing about them changes and nothing redraws.
  return useDerivedValue(() => (stopped.value ? 1 : pulse.value));
}

/**
 * The same pulse without the frame watchdog: only for what moves a finished view (a transform or opacity), which costs
 * too little for stopping it to give any frames back.
 */
export function usePulse(active: boolean) {
  const pulse = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const inView = useAmbientInView();

  useEffect(() => {
    if (!active || reduceMotion || !inView) return;
    pulse.value = withRepeat(
      withSequence(withTiming(PULSE_LOW, { duration: PULSE_HALF_MS }), withTiming(1, { duration: PULSE_HALF_MS })),
      -1,
    );
    return () => {
      cancelAnimation(pulse);
      pulse.value = 1;
    };
  }, [active, reduceMotion, inView, pulse]);

  return pulse;
}
