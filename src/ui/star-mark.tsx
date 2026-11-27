import { BlurMask, Circle, Group, Path } from '@shopify/react-native-skia';

import { starLevel } from '@/core/constellation';
import type { StarLevel, StarLook } from '@/core/constellation';
import type { WordState } from '@/core/learning';

import type { Palette } from './theme';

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

/** What a star of one level is drawn as, in dp around its center. */
interface LevelLook {
  /** A blurred circle of the star's color behind it, at 50%. */
  glow: { radius: number; blur: number } | null;
  body:
    | { kind: 'circle'; radius: number; opacity: number; outline: boolean }
    | { kind: 'points'; layers: readonly { path: string; opacity: number }[]; coreRadius: number };
}

// design/DESIGN.md §9: a dim outline, a soft point, a four-pointed star, a four-pointed star with four short points
// between its own. The shape grows with the level so the state never rests on color alone (§15).
const LOOKS: Record<StarLevel, LevelLook> = {
  0: { glow: null, body: { kind: 'circle', radius: 3, opacity: 0.5, outline: true } },
  1: { glow: { radius: 5, blur: 4 }, body: { kind: 'circle', radius: 3.4, opacity: 0.85, outline: false } },
  2: {
    glow: { radius: 6, blur: 5 },
    body: { kind: 'points', layers: [{ path: pointedStar(4, 7.5, 2.4, UP), opacity: 1 }], coreRadius: 2.2 },
  },
  3: {
    glow: { radius: 8, blur: 7 },
    body: {
      kind: 'points',
      layers: [
        { path: pointedStar(4, 5.5, 1.6, UP + Math.PI / 4), opacity: 0.8 },
        { path: pointedStar(4, 10, 2.6, UP), opacity: 1 },
      ],
      coreRadius: 2.6,
    },
  },
};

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
  const { glow, body } = LOOKS[starLevel(state, due)];
  const color = colors.state[state];
  return (
    <Group>
      {glow !== null && (
        <Circle cx={x} cy={y} r={glow.radius} color={color} opacity={0.5}>
          <BlurMask blur={glow.blur} style="normal" />
        </Circle>
      )}
      {body.kind === 'circle' ? (
        <Circle
          cx={x}
          cy={y}
          r={body.radius}
          color={color}
          opacity={body.opacity}
          style={body.outline ? 'stroke' : 'fill'}
          strokeWidth={1}
        />
      ) : (
        <Group transform={[{ translateX: x }, { translateY: y }]}>
          {body.layers.map((layer) => (
            <Path key={layer.path} path={layer.path} color={color} opacity={layer.opacity} />
          ))}
          <Circle cx={0} cy={0} r={body.coreRadius} color={colors.line} opacity={0.85} />
        </Group>
      )}
    </Group>
  );
}
