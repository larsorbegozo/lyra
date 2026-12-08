import { Canvas, Group, LinearGradient, Path, RoundedRect, vec } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { scatterStars } from '@/core/constellation';
import { pointedStar } from '@/ui/pointed-star';
import { useTheme } from '@/ui/theme';

const SPARKLES = 7;
const SPARKLE = pointedStar(4, 5, 1.4);
const SPARKLE_SCALES = [0.6, 0.85, 1.15] as const;
/** The night holds up to here, under the name, before turning to gold. */
const NIGHT_UNTIL = 0.55;

/**
 * Behind a completed group's card (design/DESIGN.md §14, Learn): night on the left turning to gold on the right, with a
 * few still gold sparkles where it is still dark enough to show them. Decoration only.
 */
export function GroupGold({ id, corner }: { id: string; corner: number }) {
  const { colors } = useTheme();
  const [box, setBox] = useState({ width: 0, height: 0 });
  const sparkles = useMemo(
    () =>
      scatterStars(SPARKLES, `palabras-gold-${id}`).map((point, index) => ({
        x: 0.52 + point.x * 0.24,
        y: 0.12 + point.y * 0.76,
        scale: SPARKLE_SCALES[index % SPARKLE_SCALES.length],
      })),
    [id],
  );

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(event: LayoutChangeEvent) => setBox(event.nativeEvent.layout)}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Canvas style={StyleSheet.absoluteFill}>
        <RoundedRect x={0} y={0} width={box.width} height={box.height} r={corner}>
          <LinearGradient
            start={vec(0, 0)}
            end={vec(box.width, 0)}
            colors={[colors.sky, colors.sky, colors.star]}
            positions={[0, NIGHT_UNTIL, 1]}
          />
        </RoundedRect>
        {sparkles.map((sparkle, index) => (
          <Group
            key={index}
            transform={[
              { translateX: sparkle.x * box.width },
              { translateY: sparkle.y * box.height },
              { scale: sparkle.scale },
            ]}
          >
            <Path path={SPARKLE} color={colors.star} />
          </Group>
        ))}
      </Canvas>
    </View>
  );
}
