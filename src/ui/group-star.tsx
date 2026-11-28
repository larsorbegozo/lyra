import { BlurMask, Circle, Group, Path } from '@shopify/react-native-skia';

import { pointedStar, UP } from './pointed-star';
import type { Palette } from './theme';

/** The stages of a group's star (design/DESIGN.md §9); the same names as `GroupStage` in the constellation feature. */
export type GroupStarStage = 'closed' | 'opened' | 'half' | 'strong' | 'complete';

/** What the sky's star of a group is drawn in: color, and the line color for cores and the orbit's point. */
export interface GroupStarColors {
  closed: string;
  opened: string;
  half: string;
  gold: string;
  starlight: string;
}

export const groupStarColorsOf = (colors: Palette): GroupStarColors => ({
  closed: colors.starNew,
  opened: colors.starLearning,
  half: colors.starFamiliar,
  gold: colors.star,
  starlight: colors.starlight,
});

// Shape and size grow with the stage as the color changes, so no stage rests on color alone (§15): a faint outline, a small
// point, a four-pointed star, a larger one with short points between, and that one inside an orbit.
const LONG = pointedStar(4, 11, 3);
const STRONG_LONG = pointedStar(4, 15, 3.6);
const STRONG_SHORT = pointedStar(4, 8, 2.2, UP + Math.PI / 4);

/** The orbit: a thin gold ellipse tilted around the star, with a small point of light on it. */
const ORBIT = {
  rx: 21,
  ry: 8,
  tilt: (-24 * Math.PI) / 180,
  dotAngle: (200 * Math.PI) / 180,
};
const ORBIT_PATH = `M${-ORBIT.rx} 0 A${ORBIT.rx} ${ORBIT.ry} 0 1 1 ${ORBIT.rx} 0 A${ORBIT.rx} ${ORBIT.ry} 0 1 1 ${-ORBIT.rx} 0 Z`;

/** Where a point at `angle` of the orbit lies, in dp around the star. */
export const orbitPoint = (angle: number): { x: number; y: number } => {
  const [x, y] = [ORBIT.rx * Math.cos(angle), ORBIT.ry * Math.sin(angle)];
  return {
    x: x * Math.cos(ORBIT.tilt) - y * Math.sin(ORBIT.tilt),
    y: x * Math.sin(ORBIT.tilt) + y * Math.cos(ORBIT.tilt),
  };
};

interface GroupStarProps {
  /** Position on the canvas, in dp. */
  x: number;
  y: number;
  stage: GroupStarStage;
  colors: GroupStarColors;
}

/** One star of the language sky. Only for use inside a Skia `Canvas`. A group's star never dims. */
export function GroupStar({ x, y, stage, colors }: GroupStarProps) {
  if (stage === 'closed') {
    return <Circle cx={x} cy={y} r={3} color={colors.closed} opacity={0.4} style="stroke" strokeWidth={1} />;
  }
  if (stage === 'opened') {
    return (
      <Group>
        <Circle cx={x} cy={y} r={7} color={colors.opened} opacity={0.5}>
          <BlurMask blur={5} style="normal" />
        </Circle>
        <Circle cx={x} cy={y} r={4} color={colors.opened} opacity={0.9} />
      </Group>
    );
  }
  const gold = stage === 'strong' || stage === 'complete';
  const color = gold ? colors.gold : colors.half;
  const orbitDot = orbitPoint(ORBIT.dotAngle);
  return (
    <Group transform={[{ translateX: x }, { translateY: y }]}>
      <Circle cx={0} cy={0} r={gold ? 13 : 8} color={color} opacity={0.5}>
        <BlurMask blur={gold ? 9 : 6} style="normal" />
      </Circle>
      {gold && <Path path={STRONG_SHORT} color={color} opacity={0.8} />}
      <Path path={gold ? STRONG_LONG : LONG} color={color} />
      <Circle cx={0} cy={0} r={gold ? 3 : 2.2} color={colors.starlight} opacity={0.85} />
      {stage === 'complete' && (
        <>
          <Group transform={[{ rotate: ORBIT.tilt }]}>
            <Path path={ORBIT_PATH} color={colors.gold} style="stroke" strokeWidth={1.2} opacity={0.9} />
          </Group>
          <Circle cx={orbitDot.x} cy={orbitDot.y} r={2.2} color={colors.starlight} />
        </>
      )}
    </Group>
  );
}
