import { Canvas, Circle } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { scatterStars } from '@/core/constellation';

import { useTheme } from './theme';

// Up to 80 background stars (with a constellation's 20, under the 150 a screen may draw, design/DESIGN.md §6), in three
// sizes and four strengths from 15% to 50%, so the sky has some depth.
const COUNT = 80;
const RADII = [0.6, 1, 1.4] as const;
const OPACITIES = [0.15, 0.25, 0.35, 0.5] as const;

/** The field's stars for `seed`: places in 0–1 of the area, each with a radius and a strength. */
export const fieldStars = (seed: string, count = COUNT) =>
  scatterStars(count, seed).map((point, index) => ({
    ...point,
    r: RADII[index % RADII.length],
    opacity: OPACITIES[index % OPACITIES.length],
  }));

/**
 * The stars of the night screens and of Home's horizon (design/DESIGN.md §2): faint points at places seeded per screen, so
 * they never move between visits. It fills its parent behind the content. A still image: nothing in it animates. Decoration, so screen readers skip it.
 */
export function StarField({ seed, count = COUNT }: { seed: string; count?: number }) {
  const { colors } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const stars = useMemo(() => fieldStars(seed, count), [seed, count]);

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(event: LayoutChangeEvent) => setSize(event.nativeEvent.layout)}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Canvas style={StyleSheet.absoluteFill}>
        {stars.map((star, index) => (
          <Circle
            key={index}
            cx={star.x * size.width}
            cy={star.y * size.height}
            r={star.r}
            color={colors.starlight}
            opacity={star.opacity}
          />
        ))}
      </Canvas>
    </View>
  );
}
