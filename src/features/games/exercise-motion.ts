import { Easing, FadeIn, FadeInRight, FadeOut, FadeOutLeft, ReduceMotion } from 'react-native-reanimated';

import { duration, ease, exitDurationShare, space } from '@/ui/theme';

/** How far an exercise travels as it arrives or leaves. Short: it reads as "next", not as a new screen. */
export const exerciseTravel = space.s6;

/**
 * One exercise handing over to the next in a session (design/DESIGN.md §6): the one answered leaves to the left, quickly
 * and eased in, while the next arrives from the right and eases out. The two overlap, as a page turning. Timed rather
 * than sprung, so repeated answers never wait on a settle.
 */
export const exerciseMotion = {
  entering: FadeInRight.duration(duration.exercise)
    .easing(Easing.bezier(...ease.enter))
    .withInitialValues({ opacity: 0, translateX: exerciseTravel })
    .reduceMotion(ReduceMotion.Never),
  exiting: FadeOutLeft.duration(Math.round(duration.exercise * exitDurationShare))
    .easing(Easing.bezier(...ease.exit))
    .withTargetValues({ opacity: 0, translateX: -exerciseTravel })
    .reduceMotion(ReduceMotion.Never),
};

/** The same hand-over with reduce motion: only the short fade the system setting asks for (design/DESIGN.md §6). */
export const exerciseFade = {
  entering: FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.Never),
  exiting: FadeOut.duration(Math.round(duration.fast * exitDurationShare)).reduceMotion(ReduceMotion.Never),
};
