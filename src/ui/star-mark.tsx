import { BlurMask, Circle, Group } from '@shopify/react-native-skia';

import type { StarLevel } from '@/core/constellation';

// Body radius, glow blur and halo per level: dim outline, soft glow, bright white, bright gold with a halo.
const BODY = [3, 3.4, 4.4, 5.2] as const;
const GLOW = [0, 4, 5, 7] as const;
const HALO_RADIUS = 10;

interface StarMarkProps {
  /** Position on the canvas, in dp. */
  x: number;
  y: number;
  level: StarLevel;
  /** Passed in because a Skia canvas does not see the theme context: the gold of level 3 and the white of the rest. */
  colors: { star: string; starlight: string };
}

/** One star of a constellation, drawn for its level (design/DESIGN.md §9). Only for use inside a Skia `Canvas`. */
export function StarMark({ x, y, level, colors }: StarMarkProps) {
  const gold = level === 3;
  const color = gold ? colors.star : colors.starlight;
  return (
    <Group>
      {GLOW[level] > 0 && (
        <Circle cx={x} cy={y} r={BODY[level] + 2} color={color} opacity={0.5}>
          <BlurMask blur={GLOW[level]} style="normal" />
        </Circle>
      )}
      {gold && <Circle cx={x} cy={y} r={HALO_RADIUS} color={color} style="stroke" strokeWidth={1.5} opacity={0.45} />}
      {level === 0 ? (
        <Circle cx={x} cy={y} r={BODY[0]} color={color} style="stroke" strokeWidth={1} opacity={0.5} />
      ) : (
        <Circle cx={x} cy={y} r={BODY[level]} color={color} opacity={level === 1 ? 0.75 : 1} />
      )}
    </Group>
  );
}
