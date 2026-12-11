import { Canvas, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { interpolate, interpolateColor, useDerivedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { useTheme } from '@/ui/theme';

import type { Ramp } from './camino-layout';
import { shade } from './camino-geometry';

/** The zone, fractional while a boundary is crossed, at `y` of the content. Runs on the UI thread. */
export function zoneAt(y: number, ramp: Ramp): number {
  'worklet';
  return ramp.inputs.length === 0 ? 0 : interpolate(y, ramp.inputs, ramp.outputs, 'clamp');
}

/**
 * Behind the list: one gradient whose colors follow the zone under the middle of the screen, driven by the scroll
 * position on the UI thread. The zone palettes are placeholders from theme tokens; the art is Lars's decision.
 */
export function CaminoBackdrop({
  scrollY,
  height,
  ramp,
}: {
  scrollY: SharedValue<number>;
  height: number;
  ramp: Ramp;
}) {
  const { colors, category } = useTheme();
  const { width } = useWindowDimensions();
  const tops = [category.sky.soft, shade(category.violet.fill, 0.55), shade(category.cocoa.fill, 0.5)];
  const bottoms = [category.lime.soft, category.coral.soft, category.amber.soft];
  const zones = [0, 1, 2];
  const gradient = useDerivedValue(() => {
    const zone = zoneAt(scrollY.value + height / 2, ramp);
    return [interpolateColor(zone, zones, tops), interpolateColor(zone, zones, bottoms)];
  });
  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      <Rect x={0} y={0} width={width} height={height} color={colors.background}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={gradient} />
      </Rect>
    </Canvas>
  );
}
