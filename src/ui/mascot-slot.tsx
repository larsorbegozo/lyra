import { Canvas, Group } from '@shopify/react-native-skia';

import { StarMark, starColorsOf } from './star-mark';
import { useTheme } from './theme';

/** The width of a Dominada word's star as `StarMark` draws it, in its own dp (design/DESIGN.md §9). */
const STAR_WIDTH = 20;

/**
 * The mascot's fixed-size frame (design/DESIGN.md §10, §11). Until Lyra's art is ready it holds a Dominada word's star,
 * the one of the splash and the app icon, filling the same size. It is decoration, so a screen reader skips it.
 */
export function MascotSlot({ size: slot }: { size: 'sm' | 'md' | 'lg' }) {
  const { colors, size } = useTheme();
  const side = { sm: size.mascotSm, md: size.mascotMd, lg: size.mascotLg }[slot];
  return (
    <Canvas
      style={{ width: side, height: side }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Group transform={[{ scale: side / STAR_WIDTH }]}>
        <StarMark
          x={STAR_WIDTH / 2}
          y={STAR_WIDTH / 2}
          look={{ state: 'mastered', due: false }}
          colors={starColorsOf(colors)}
        />
      </Group>
    </Canvas>
  );
}
