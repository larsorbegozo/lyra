import { LYRA_ART } from '@/features/lyra/lyra-art';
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

/** Lyra on the results. Happy and celebrating are the reference's own drawings, used by Contrarreloj only. */
export const LYRA_RESULTS = {
  happy: {
    moving: require('../../../assets/motion/lyra-contrarreloj-happy.webp'),
    still: require('../../../assets/motion/still/lyra-contrarreloj-happy.png'),
  },
  celebrating: {
    moving: require('../../../assets/motion/lyra-contrarreloj-celebrating.webp'),
    still: require('../../../assets/motion/still/lyra-contrarreloj-celebrating.png'),
  },
  curious: LYRA_CURIOUS,
  love: LYRA_ART.love,
} satisfies Record<string, MotionArt>;
