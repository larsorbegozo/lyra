import { Group, Path } from '@shopify/react-native-skia';

import { pointedStar } from '@/ui/pointed-star';

const STAR = pointedStar(5, 8, 3.4);
/** How wide the three stars are, in dp, around their center. */
export const STARS_WIDTH = 56;

/** A part's three stars as Skia draws them, the middle one a little higher. Only for use inside a `Canvas`. */
export function PartStars({ cx, cy, count, lit, unlit }: { cx: number; cy: number; count: number; lit: string; unlit: string }) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <Group key={i} transform={[{ translateX: cx + (i - 1) * 19 }, { translateY: cy + (i === 1 ? -4 : 3) }]}>
          <Path path={STAR} color={i < count ? lit : unlit} />
        </Group>
      ))}
    </>
  );
}
