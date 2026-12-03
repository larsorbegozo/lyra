import type { ReactNode } from 'react';
import Animated, { Easing, FadeIn, FadeInDown, ReduceMotion, useReducedMotion } from 'react-native-reanimated';

import { duration, ease, space } from '@/ui/theme';

/** Each block comes in this long after the one above it. */
const STEP_MS = 60;

/**
 * The entrance of a block of Misiones (design/DESIGN.md §14): it rises and fades in when it first appears, after the
 * blocks above it. The tab stays mounted, so that is once per run of the app. With reduce motion it only fades.
 */
export function Arrive({ index, children }: { index: number; children: ReactNode }) {
  const reduceMotion = useReducedMotion();
  const entering = reduceMotion
    ? FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never)
    : FadeInDown.duration(duration.base)
        .delay(index * STEP_MS)
        .easing(Easing.bezier(...ease.enter))
        .withInitialValues({ transform: [{ translateY: space.s3 }] });
  return <Animated.View entering={entering}>{children}</Animated.View>;
}
