import { useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useAmbientInView } from './ambient-scope';
import { useFrameWatchdog } from './use-frame-watchdog';

/**
 * A value that runs from 0 to 1 every `ms`, over and over, for ambient motion (design/DESIGN.md §6). It holds 0, which
 * must be the still picture, with reduce motion, out of view and while frames are too slow.
 */
export function useLoop(ms: number) {
  const time = useSharedValue(0);
  const reduceMotion = useReducedMotion();
  const inView = useAmbientInView();
  const stopped = useFrameWatchdog(!reduceMotion);

  useEffect(() => {
    if (reduceMotion || !inView) return;
    time.value = withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1);
    return () => {
      cancelAnimation(time);
      time.value = 0;
    };
  }, [ms, reduceMotion, inView, time]);

  return useDerivedValue(() => (stopped.value ? 0 : time.value));
}
