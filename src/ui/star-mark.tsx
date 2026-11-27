import { BlurMask, Circle, Group, Path } from '@shopify/react-native-skia';

import { starLevel } from '@/core/constellation';
import type { StarLook } from '@/core/constellation';
import type { WordState } from '@/core/learning';

import type { Palette } from './theme';

// Per level (design/DESIGN.md §9): a dim outline, a soft point, a four-pointed star, a four-pointed star with four short
// points between its own. The shape grows with the level so the state never rests on color alone (§15).
const DOT_RADIUS = [3, 3.4] as const;
const GLOW = [0, 4, 5, 7] as const;
const GLOW_RADIUS = [0, 5, 6, 8] as const;
const CORE_RADIUS = [0, 0, 2.2, 2.6] as const;

/** A star polygon centered on 0,0, its first point at `firstAngle`; `inner` is the radius of the notches between points. */
function pointedStar(points: number, outer: number, inner: number, firstAngle: number): string {
  const corners = Array.from({ length: points * 2 }, (_, i) => {
    const angle = firstAngle + (i * Math.PI) / points;
    const radius = i % 2 === 0 ? outer : inner;
    return `${(Math.cos(angle) * radius).toFixed(2)} ${(Math.sin(angle) * radius).toFixed(2)}`;
  });
  return `M${corners.join(' L')} Z`;
}

const UP = -Math.PI / 2;
const FAMILIAR_POINTS = pointedStar(4, 7.5, 2.4, UP);
const MASTERED_POINTS = pointedStar(4, 10, 2.6, UP);
const MASTERED_SHORT_POINTS = pointedStar(4, 5.5, 1.6, UP + Math.PI / 4);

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
 * One star of a constellation (design/DESIGN.md §9): its color from the word's state, its shape, size and brightness
 * from its level (the state, one step dimmer while a review is due). Only for use inside a Skia `Canvas`.
 */
export function StarMark({ x, y, look: { state, due }, colors }: StarMarkProps) {
  const level = starLevel(state, due);
  const color = colors.state[state];
  if (level === 0) {
    return <Circle cx={x} cy={y} r={DOT_RADIUS[0]} color={color} style="stroke" strokeWidth={1} opacity={0.5} />;
  }
  return (
    <Group>
      <Circle cx={x} cy={y} r={GLOW_RADIUS[level]} color={color} opacity={0.5}>
        <BlurMask blur={GLOW[level]} style="normal" />
      </Circle>
      {level === 1 ? (
        <Circle cx={x} cy={y} r={DOT_RADIUS[1]} color={color} opacity={0.85} />
      ) : (
        <Group transform={[{ translateX: x }, { translateY: y }]}>
          {level === 3 && <Path path={MASTERED_SHORT_POINTS} color={color} opacity={0.8} />}
          <Path path={level === 3 ? MASTERED_POINTS : FAMILIAR_POINTS} color={color} />
          <Circle cx={0} cy={0} r={CORE_RADIUS[level]} color={colors.line} opacity={0.85} />
        </Group>
      )}
    </Group>
  );
}
