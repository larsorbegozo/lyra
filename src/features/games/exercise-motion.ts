import { Easing, FadeIn, FadeInRight, FadeOut, FadeOutLeft, ReduceMotion } from 'react-native-reanimated';

import { duration, ease, exitDurationShare, space, spring } from '@/ui/theme';

/** How far an exercise travels as it arrives or leaves. Short: it reads as "next", not as a new screen. */
const TRAVEL = space.s7;

/**
 * One exercise handing over to the next in a session (design/DESIGN.md §6): the one answered leaves to the left, quickly
 * and eased, while the next arrives from the right and settles with `springSettle`. The two overlap, as a page turning.
 */
export const exerciseMotion = {
  entering: FadeInRight.springify(spring.settle.duration)
    .dampingRatio(spring.settle.dampingRatio)
    .withInitialValues({ opacity: 0, translateX: TRAVEL })
    .reduceMotion(ReduceMotion.Never),
  exiting: FadeOutLeft.duration(Math.round(duration.base * exitDurationShare))
    .easing(Easing.bezier(...ease.exit))
    .withTargetValues({ opacity: 0, translateX: -TRAVEL })
    .reduceMotion(ReduceMotion.Never),
};

/** The same hand-over with reduce motion: only the 160 ms fade the system setting asks for (design/DESIGN.md §6). */
export const exerciseFade = {
  entering: FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never),
  exiting: FadeOut.duration(Math.round(duration.fast * exitDurationShare)).reduceMotion(ReduceMotion.Never),
};
