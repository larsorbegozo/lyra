import { useCallback, useEffect } from 'react';
import {
  cancelAnimation,
  Easing,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { RevealStep } from '@/core/constellation';

import type { Reveal } from './constellation';
import { duration } from './theme';
import { useFrameWatchdog } from './use-frame-watchdog';

/** The whole reveal: one `duration.slow` step per star, at least `celebrateMin`, at most `celebrateSequenceMax`. */
export const revealDuration = (count: number): number =>
  Math.min(duration.celebrateSequenceMax, Math.max(duration.celebrateMin, count * duration.slow));

/**
 * The results screen's constellation animation (design/DESIGN.md §6, §9): runs once when the screen appears, jumps to
 * the end when `skip` is called (a tap), is already finished with reduce motion, and ends by itself if the phone cannot
 * keep 45 fps. `reveal` is undefined when there are no stars to light.
 */
export function useReveal(steps: readonly RevealStep[]): { reveal: Reveal | undefined; skip: () => void } {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  const stopped = useFrameWatchdog(steps.length > 0 && !reduceMotion);
  const shown = useDerivedValue(() => (stopped.value ? 1 : progress.value));

  useEffect(() => {
    if (steps.length === 0 || reduceMotion) return;
    progress.set(withTiming(1, { duration: revealDuration(steps.length), easing: Easing.linear }));
    return () => cancelAnimation(progress);
  }, [steps, reduceMotion, progress]);

  const skip = useCallback(() => {
    cancelAnimation(progress);
    progress.set(1);
  }, [progress]);

  return { reveal: steps.length === 0 ? undefined : { steps, progress: shown }, skip };
}
