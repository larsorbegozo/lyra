import { BlurMask, Circle, Group } from '@shopify/react-native-skia';

import { starLevel } from '@/core/constellation';
import type { StarLook } from '@/core/constellation';
import type { WordState } from '@/core/learning';

import type { Palette } from './theme';

// Body radius, glow blur and halo per level: dim outline, soft glow, bright, bright with a halo.
const BODY = [3, 3.4, 4.4, 5.2] as const;
const GLOW = [0, 4, 5, 7] as const;
const HALO_RADIUS = 10;

/** A Skia canvas does not see the theme context, so the colors are passed in: one per state, and the lines'. */
export interface StarColors {
  state: Record<WordState, string>;
  line: string;
}

export const starColorsOf = (colors: Palette): StarColors => ({
  state: {
    new: colors.starNew,
    learning: colors.starLearning,
    familiar: colors.starFamiliar,
    mastered: colors.star,
  },
  line: colors.starlight,
});

interface StarMarkProps {
  /** Position on the canvas, in dp. */
  x: number;
  y: number;
  look: StarLook;
  colors: StarColors;
}

/**
 * One star of a constellation (design/DESIGN.md §9): its color from the word's state, its size and brightness from its
 * level (the state, one step dimmer while a review is due). Only for use inside a Skia `Canvas`.
 */
export function StarMark({ x, y, look: { state, due }, colors }: StarMarkProps) {
  const level = starLevel(state, due);
  const color = colors.state[state];
  return (
    <Group>
      {GLOW[level] > 0 && (
        <Circle cx={x} cy={y} r={BODY[level] + 2} color={color} opacity={0.5}>
          <BlurMask blur={GLOW[level]} style="normal" />
        </Circle>
      )}
      {level === 3 && (
        <Circle cx={x} cy={y} r={HALO_RADIUS} color={color} style="stroke" strokeWidth={1.5} opacity={0.45} />
      )}
      {level === 0 ? (
        <Circle cx={x} cy={y} r={BODY[0]} color={color} style="stroke" strokeWidth={1} opacity={0.5} />
      ) : (
        <Circle cx={x} cy={y} r={BODY[level]} color={color} opacity={level === 1 ? 0.75 : 1} />
      )}
    </Group>
  );
}
