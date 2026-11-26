import { Canvas, Path } from '@shopify/react-native-skia';

import { useTheme } from './theme';

/** The outline of a five-pointed star filling a square of `side` dp. */
function starPath(side: number): string {
  const center = side / 2;
  const points = Array.from({ length: 10 }, (_, index) => {
    const reach = index % 2 === 0 ? center : center * 0.45;
    const angle = (index * Math.PI) / 5 - Math.PI / 2;
    return `${center + reach * Math.cos(angle)} ${center + reach * Math.sin(angle)}`;
  });
  return `M${points.join(' L')} Z`;
}

/**
 * The mascot's fixed-size frame (design/DESIGN.md §10, §11). Until Lyra's art is ready it holds a star silhouette of the
 * same size. It is decoration, so a screen reader skips it.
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
      <Path path={starPath(side)} color={colors.star} />
    </Canvas>
  );
}
