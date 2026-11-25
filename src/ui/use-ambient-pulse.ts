import { useEffect } from 'react';
import {
  cancelAnimation,
  useDerivedValue,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

const PULSE_LOW = 0.45;
const PULSE_HALF_MS = 1100;
/** Ambient animation stops if frames average slower than this over a second: below 45 fps (design/DESIGN.md §6). */
const SLOW_FRAME_MS = 22;

/**
 * A value that pulses between 1 and `PULSE_LOW` while `active` (for the stars that are due) until the screen is left. It stays still with reduce
 * motion, and stops by itself if the phone cannot keep 45 fps (the stars then hold full strength).
 */
export function useAmbientPulse(active: boolean) {
  const pulse = useSharedValue(1);
  const reduceMotion = useReducedMotion();
  const stopped = useSharedValue(false);
  const elapsed = useSharedValue(0);
  const frames = useSharedValue(0);

  useEffect(() => {
    if (!active || reduceMotion) return;
    pulse.value = withRepeat(
      withSequence(withTiming(PULSE_LOW, { duration: PULSE_HALF_MS }), withTiming(1, { duration: PULSE_HALF_MS })),
      -1,
    );
    return () => {
      cancelAnimation(pulse);
      pulse.value = 1;
    };
  }, [active, reduceMotion, pulse]);

  useFrameCallback((frame) => {
    if (!active || stopped.value || frame.timeSincePreviousFrame === null) return;
    elapsed.value += frame.timeSincePreviousFrame;
    frames.value += 1;
    if (elapsed.value < 1000) return;
    if (elapsed.value / frames.value > SLOW_FRAME_MS) {
      stopped.value = true;
    }
    elapsed.value = 0;
    frames.value = 0;
  });

  // Once stopped the stars hold full strength, so nothing about them changes and nothing redraws.
  return useDerivedValue(() => (stopped.value ? 1 : pulse.value));
}
