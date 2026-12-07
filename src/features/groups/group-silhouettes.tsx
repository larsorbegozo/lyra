import { Canvas, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { useWindowDimensions } from 'react-native';
import { Easing, useDerivedValue, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { duration, screenGutter, space, useTheme } from '@/ui/theme';

/** More than a screen holds, so the rows run past its bottom edge, under the system's bar. */
const ROWS = 12;
/** How wide the lighter band is, as a share of the screen's content width. */
const BAND = 0.6;

/**
 * The shapes of a group's part chips and first words, which its screen slides in with while they are not drawn yet
 * (design/DESIGN.md §6). A lighter band crosses them from left to right, to say something is on its way; with reduce
 * motion they hold still. One canvas, so they cost the slide nothing, and nothing for a screen reader.
 */
export function GroupSilhouettes({ parts }: { parts: number }) {
  const { colors, radius, size } = useTheme();
  const width = useWindowDimensions().width - screenGutter * 2;
  const reduceMotion = useReducedMotion();

  const passed = useSharedValue(0);
  useEffect(() => {
    if (!reduceMotion) passed.set(withRepeat(withTiming(1, { duration: duration.shimmer, easing: Easing.linear }), -1));
  }, [reduceMotion, passed]);
  // The band starts and ends out of sight, past each side.
  const band = width * BAND;
  const from = useDerivedValue(() => vec(passed.get() * (width + band) - band, 0));
  const to = useDerivedValue(() => vec(passed.get() * (width + band), 0));

  const rowHeight = size.listRowMin + space.s4;
  const rowsTop = size.touchMin + space.s4;
  const shapes = [
    ...Array.from({ length: parts }, (_, part) => ({
      x: part * (size.buttonHeightLarge + space.s2),
      y: 0,
      width: size.buttonHeightLarge,
      height: size.touchMin,
      // A pill.
      r: size.touchMin / 2,
    })),
    ...Array.from({ length: ROWS }, (_, row) => ({
      x: 0,
      y: rowsTop + row * (rowHeight + space.s2),
      width,
      height: rowHeight,
      r: radius.md,
    })),
  ];

  return (
    <Canvas
      style={{ width, height: rowsTop + ROWS * (rowHeight + space.s2) }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {shapes.map((shape) => (
        <RoundedRect key={`${shape.x}-${shape.y}`} {...shape}>
          <LinearGradient start={from} end={to} colors={[colors.surfaceSunken, colors.surface, colors.surfaceSunken]} />
        </RoundedRect>
      ))}
    </Canvas>
  );
}
