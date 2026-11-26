import { Canvas, Circle, Group } from '@shopify/react-native-skia';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';

import { scatterStars } from '@/core/constellation';

import { useTheme } from './theme';
import { useAmbientPulse } from './use-ambient-pulse';

// Within the 150 a star field may draw (design/DESIGN.md §6).
const STARS = scatterStars(70, 'night-sky');
/** Every nth star twinkles; the rest hold still. */
const TWINKLE_EVERY = 4;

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

  const draw = (twinkling: boolean) =>
    STARS.map((star, index) =>
      (index % TWINKLE_EVERY === 0) !== twinkling ? null : (
        <Circle
          key={index}
          cx={star.x * size.width}
          cy={star.y * size.height}
          // Three sizes, 0.8 to 2dp, so the sky has some depth.
          r={0.8 + (index % 3) * 0.6}
          color={colors.starlight}
          opacity={twinkling ? 0.9 : 0.5}
        />
      ),
    );

  return (
    <View
      onLayout={(event: LayoutChangeEvent) => setSize(event.nativeEvent.layout)}
      style={[styles.sky, { backgroundColor: colors.sky, borderRadius: radius.xl }, style]}
    >
      <Canvas style={styles.canvas} pointerEvents="none">
        {draw(false)}
        <Group opacity={twinkle}>{draw(true)}</Group>
      </Canvas>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sky: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  canvas: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});
