import type { MotionArt } from '@/ui/motion-sprite';

/** Lyra's pixel-art loops on the screens that follow a session (design/DESIGN.md §14, Session results). */
export const LYRA_ART = {
  happy: {
    moving: require('../../../assets/motion/lyra-happy.webp'),
    still: require('../../../assets/motion/still/lyra-happy.png'),
  },
  celebrating: {
    moving: require('../../../assets/motion/lyra-celebrating.webp'),
    still: require('../../../assets/motion/still/lyra-celebrating.png'),
  },
  reading: {
    moving: require('../../../assets/motion/lyra-reading.webp'),
    still: require('../../../assets/motion/still/lyra-reading.png'),
  },
  love: {
    moving: require('../../../assets/motion/lyra-love.webp'),
    still: require('../../../assets/motion/still/lyra-love.png'),
  },
  achievement: {
    moving: require('../../../assets/motion/lyra-achievement.webp'),
    still: require('../../../assets/motion/still/lyra-achievement.png'),
  },
  resting: {
    moving: require('../../../assets/motion/lyra-resting.webp'),
    still: require('../../../assets/motion/still/lyra-resting.png'),
  },
} satisfies Record<string, MotionArt>;
