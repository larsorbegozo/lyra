import { Canvas, Circle, Group } from '@shopify/react-native-skia';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';

import { scatterStars } from '@/core/constellation';

import { useTheme } from './theme';
import { useAmbientPulse } from './use-ambient-pulse';

// 70 stars, within the 150 a star field may draw (design/DESIGN.md §6), in three sizes (0.8 to 2dp) for some depth.
const STARS = scatterStars(70, 'night-sky').map((point, index) => ({ ...point, r: 0.8 + (index % 3) * 0.6 }));
// A quarter of them twinkle; the rest hold still.
const TWINKLING = STARS.filter((_, index) => index % 4 === 0);
const STILL = STARS.filter((_, index) => index % 4 !== 0);

interface NightSkyProps {
  /** Drawn over the stars, centered. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * A decorative night sky with a few twinkling stars (design/DESIGN.md §11), for moments with nothing to chart yet, such
 * as the welcome screen. It shows no data: a learner's stars are the `Constellation`. One Skia canvas; the twinkle is
 * still with reduce motion and stops itself if frames get slow.
 */
export function NightSky({ children, style }: NightSkyProps) {
  const { colors, radius } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const twinkle = useAmbientPulse(true);

  const draw = (stars: typeof STARS, opacity: number) =>
    stars.map((star, index) => (
      <Circle
        key={index}
        cx={star.x * size.width}
        cy={star.y * size.height}
        r={star.r}
        color={colors.starlight}
        opacity={opacity}
      />
    ));

  return (
    <View
      onLayout={(event: LayoutChangeEvent) => setSize(event.nativeEvent.layout)}
      style={[styles.sky, { backgroundColor: colors.sky, borderRadius: radius.xl }, style]}
    >
      <Canvas style={styles.canvas} pointerEvents="none">
        {draw(STILL, 0.5)}
        <Group opacity={twinkle}>{draw(TWINKLING, 0.9)}</Group>
      </Canvas>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sky: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  canvas: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});
