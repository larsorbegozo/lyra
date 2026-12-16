import { Canvas, Circle } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { cancelAnimation, Easing, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useAmbientInView } from '@/ui/ambient-scope';
import { useTheme } from '@/ui/theme';

import { ABOVE, BELOW, NODE } from './camino-geometry';

/**
 * The only part of the path that moves: a halo that swells around the next step and fades, in a loop. Everything else is
 * drawn once. With reduce motion the halo stands still.
 */
export function CaminoLive({ cx, cy, width, height, animate }: { cx: number; cy: number; width: number; height: number; animate: boolean }) {
  const { colors } = useTheme();
  const loop = useSharedValue(0);
  const inView = useAmbientInView();
  useEffect(() => {
    if (!animate || !inView) return;
    loop.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false);
    return () => {
      cancelAnimation(loop);
      loop.value = 0;
    };
  }, [animate, inView, loop]);
  const radius = useDerivedValue(() => NODE / 2 + 4 + (animate ? loop.value * 14 : 0));
  const alpha = useDerivedValue(() => (animate ? 0.75 * (1 - loop.value) : 0.5));
  return (
    <Canvas style={{ position: 'absolute', top: -ABOVE, left: 0, width, height: height + ABOVE + BELOW }} pointerEvents="none">
      <Circle cx={cx} cy={cy + ABOVE} r={radius} color={colors.star} style="stroke" strokeWidth={3} opacity={alpha} />
    </Canvas>
  );
}
