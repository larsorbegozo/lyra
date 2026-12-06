import { Canvas, Group, RadialGradient, Rect } from '@shopify/react-native-skia';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { StarField } from '@/ui/star-field';
import { horizon, horizonHalfWidth, screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';
import type { ColorScheme } from '@/ui/theme';

/** Where the light gradient turns too light for light status bar icons. The dark one never does. */
const TOO_LIGHT = horizon.light.positions[3];
type Stops = (typeof horizon)[ColorScheme];
/**
 * The band's whole height. What is on it ends at the second stop, so its words stay on a dark sky, and the rest is the
 * way into the page under it.
 */
const bandHeight = (stops: Stops, above: number, content: number) => (above + content) / stops.positions[1];
/** Fewer than a whole night screen's stars: they share only the top of one. */
const STARS = 32;

interface HorizonProps {
  /** How far the band reaches above its content: the status bar and the screen's top padding. */
  above: number;
  /** Told how far down the screen's content the light band stays too dark for dark status bar icons. */
  onDepth: (depth: number) => void;
  children: ReactNode;
}

/**
 * The top of Home (design/DESIGN.md §2, the horizon): the header and Lyra on a night band that turns into
 * the page under it through violet. It scrolls with them, and everything in it takes the dark palette.
 */
export function Horizon(props: HorizonProps) {
  // Read outside the dark scope: the band's stops follow the theme of the page under it.
  const { scheme } = useTheme();
  return (
    <ThemeProvider scheme="dark">
      <Band {...props} stops={horizon[scheme]} />
    </ThemeProvider>
  );
}

function Band({ above, onDepth, stops, children }: HorizonProps & { stops: Stops }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const height = bandHeight(stops, above, size.height);
  const width = size.width + screenGutter * 2;

  const onLayout = (event: LayoutChangeEvent) => {
    const layout = event.nativeEvent.layout;
    setSize({ width: layout.width, height: layout.height });
    onDepth(bandHeight(horizon.light, above, layout.height) * TOO_LIGHT);
  };

  return (
    <View testID="horizon-content" onLayout={onLayout} style={styles.content}>
      {size.height > 0 && (
        <Backdrop stops={stops} top={above} width={width} height={height} night={above + size.height} />
      )}
      {children}
    </View>
  );
}

interface BackdropProps {
  stops: Stops;
  top: number;
  width: number;
  height: number;
  /** How far down the sky is plain night, where the stars are. */
  night: number;
}

/** The gradient and its stars, behind the content and past its edges. Decoration, so it takes no touches. */
function Backdrop({ stops, top, width, height, night }: BackdropProps) {
  const { colors } = useTheme();
  return (
    <View
      testID="horizon"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.backdrop, { top: -top, width, height }]}
    >
      <Canvas style={StyleSheet.absoluteFill}>
        {/* A circle of radius 1 stretched to the ellipse, centered on the top edge. */}
        <Group transform={[{ translateX: width / 2 }, { scaleX: width * horizonHalfWidth }, { scaleY: height }]}>
          <Rect x={-0.5 / horizonHalfWidth} y={0} width={1 / horizonHalfWidth} height={1} color={colors.sky} dither>
            <RadialGradient c={{ x: 0, y: 0 }} r={1} colors={[...stops.colors]} positions={[...stops.positions]} />
          </Rect>
        </Group>
      </Canvas>
      <View style={{ height: night }}>
        <StarField seed="home" count={STARS} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // The margin sets the lit card lower on the gradient: clear of the dark violet in light mode, on the glow in dark. It was
  // `space.s9` until Lyra's glow arrived (6 December 2026); `space.s5` keeps both, with the card a little higher.
  content: { gap: space.s6, marginBottom: space.s5 },
  backdrop: { position: 'absolute', left: -screenGutter },
});
