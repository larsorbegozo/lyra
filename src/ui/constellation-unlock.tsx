import { Circle, Group } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import type { StarLook } from '@/core/constellation';

import { between } from './constellation-reveal';
import { StarMark } from './star-mark';
import type { StarColors } from './star-mark';

/** How a closed part's stars are drawn: what an opening star starts from. */
export interface FaintLook {
  radius: number;
  opacity: number;
}

interface UnlockingStar extends StarLook {
  id: string;
  /** Position on the canvas, in dp. */
  x: number;
  y: number;
  /** 0 at the card's left edge, 1 at its right: when in the sweep it opens. */
  across: number;
}

interface UnlockingStarsProps {
  stars: readonly UnlockingStar[];
  /** Runs from 0 to 1 across the sweep. */
  sweep: SharedValue<number>;
  colors: StarColors;
  faint: FaintLook;
  scale: number;
}

/** Each star takes this share of the sweep to open; the left edge starts first, the right edge ends last. */
const STAR_SHARE = 0.3;

/**
 * A part being opened (design/DESIGN.md §9, "Opening a part"): its stars sweep in from left to right, each from the closed
 * part's faint dot to its own look. Only for use inside a Skia `Canvas`.
 */
export function UnlockingStars({ stars, ...rest }: UnlockingStarsProps) {
  return stars.map((star) => <OpeningStar key={star.id} star={star} {...rest} />);
}

function OpeningStar({ star, sweep, colors, faint, scale }: Omit<UnlockingStarsProps, 'stars'> & { star: UnlockingStar }) {
  const start = star.across * (1 - STAR_SHARE);
  const shown = useDerivedValue(() => between(sweep.value, start, start + STAR_SHARE));
  const dot = useDerivedValue(() => faint.opacity * (1 - shown.value));
  return (
    <>
      <Circle cx={star.x} cy={star.y} r={faint.radius} color={colors.line} opacity={dot} />
      <Group opacity={shown}>
        <StarMark x={star.x} y={star.y} look={star} colors={colors} scale={scale} />
      </Group>
    </>
  );
}
