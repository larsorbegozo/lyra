import type { MotionArt } from './motion-sprite';

/** The motion pack's icons (design/DESIGN.md §14, Session results). All draw themselves once but the flame, which burns. */
export const PACK_ICONS = {
  flame: {
    moving: require('../../assets/motion/streak.webp'),
    still: require('../../assets/motion/still/streak.png'),
  },
  check: {
    moving: require('../../assets/motion/completed.webp'),
    still: require('../../assets/motion/still/completed.png'),
  },
  trophy: {
    moving: require('../../assets/motion/trophy.webp'),
    still: require('../../assets/motion/still/trophy.png'),
  },
  book: {
    moving: require('../../assets/motion/study.webp'),
    still: require('../../assets/motion/still/study.png'),
  },
  dumbbell: {
    moving: require('../../assets/motion/practice.webp'),
    still: require('../../assets/motion/still/practice.png'),
  },
  target: {
    moving: require('../../assets/motion/review.webp'),
    still: require('../../assets/motion/still/review.png'),
  },
  stairs: {
    moving: require('../../assets/motion/level-glyph.webp'),
    still: require('../../assets/motion/still/level-glyph.png'),
  },
  bell: {
    moving: require('../../assets/motion/reminder-glyph.webp'),
    still: require('../../assets/motion/still/reminder-glyph.png'),
  },
} satisfies Record<string, MotionArt>;
