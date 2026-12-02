import type { AvatarKey } from '@/data/settings-repository';

import type { StarDrawing } from './letter-glyphs';

/** The eight hand-picked constellations a learner can choose instead of their initial (design/DESIGN.md §14 Profile). */
export const CONSTELLATION_AVATARS: Readonly<Record<Exclude<AvatarKey, 'auto' | 'photo'>, StarDrawing>> = {
  'constellation-1': {
    tone: 'violet',
    stars: [[22, 70], [40, 42], [62, 52], [78, 26]],
    lines: [[0, 1, 2, 3]],
  },
  'constellation-2': {
    tone: 'teal',
    stars: [[50, 20], [72, 44], [58, 76], [30, 62]],
    lines: [[0, 1, 2, 3, 0]],
  },
  'constellation-3': {
    tone: 'amber',
    stars: [[20, 38], [44, 30], [52, 56], [80, 62], [40, 80]],
    lines: [[0, 1, 2, 3], [2, 4]],
  },
  'constellation-4': {
    tone: 'coral',
    stars: [[24, 30], [50, 50], [76, 30], [50, 82]],
    lines: [[0, 1, 2], [1, 3]],
  },
  'constellation-5': {
    tone: 'sky',
    stars: [[18, 62], [36, 40], [58, 58], [82, 34], [44, 20]],
    lines: [[0, 1, 2, 3], [1, 4]],
  },
  'constellation-6': {
    tone: 'magenta',
    stars: [[30, 24], [30, 74], [70, 50]],
    lines: [[0, 1, 2, 0]],
  },
  'constellation-7': {
    tone: 'lime',
    stars: [[18, 50], [36, 34], [54, 50], [72, 34], [84, 50]],
    lines: [[0, 1, 2, 3, 4]],
  },
  'constellation-8': {
    tone: 'cocoa',
    stars: [[26, 68], [44, 44], [66, 66], [74, 30], [30, 28]],
    lines: [[0, 1, 2, 3], [1, 4]],
  },
};
