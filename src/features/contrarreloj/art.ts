import type { MotionArt } from '@/ui/motion-sprite';

/** The stopwatch of the mode. It plays once and holds its last frame. */
export const STOPWATCH: MotionArt = {
  moving: require('../../../assets/session-intro/contrarreloj-icon.webp'),
  still: require('../../../assets/session-intro/contrarreloj-icon-still.png'),
};

/** Lyra puzzled, from the Contrarreloj reference: what went wrong. */
export const LYRA_CURIOUS: MotionArt = {
  moving: require('../../../assets/motion/lyra-curious.webp'),
  still: require('../../../assets/motion/still/lyra-curious.png'),
};
