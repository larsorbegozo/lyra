import { Canvas, Group, RadialGradient, Rect } from '@shopify/react-native-skia';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { StarField } from '@/ui/star-field';
import { horizon, screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';

/**
 * The ellipse's half width, in screen widths. Wide, so the horizon curves gently: a tighter curve brings the light up
 * under the words at the screen's sides.
 */
const ELLIPSE_WIDTH = 2;
/** Where the gradient stops being plain night: what is on the band ends here, so its words stay on a dark sky. */
const NIGHT_END = horizon.positions[1];
/** From here down the violet is too light for light status bar icons. */
const TOO_LIGHT = horizon.positions[3];
/** The band's whole height: night ends where the content does, and the rest is the way into paper. */
const bandHeight = (above: number, content: number) => (above + content) / NIGHT_END;
/** Fewer than a whole night screen's stars: they share only the top of one. */
const STARS = 32;

interface HorizonProps {
  /** How far the band reaches above its content: the status bar and the screen's top padding. */
  above: number;
  /** Told how far down the screen's content the band stays too dark for dark status bar icons. */
  onDepth: (depth: number) => void;
  children: ReactNode;
}

/**
 * The top of Home in light mode (design/DESIGN.md §2, the horizon): the header and the constellation on a night band
 * that turns into paper through violet. It scrolls with them, and everything in it takes the dark palette.
 */
export function Horizon({ above, onDepth, children }: HorizonProps) {
  return (
    <ThemeProvider scheme="dark">
      <Band above={above} onDepth={onDepth}>
        {children}
      </Band>
    </ThemeProvider>
  );
}

function Band({ above, onDepth, children }: HorizonProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const height = bandHeight(above, size.height);
  const width = size.width + screenGutter * 2;

  const onLayout = (event: LayoutChangeEvent) => {
    const layout = event.nativeEvent.layout;
    setSize({ width: layout.width, height: layout.height });
    onDepth(bandHeight(above, layout.height) * TOO_LIGHT);
  };

  return (
    <View testID="horizon-content" onLayout={onLayout} style={styles.content}>
      {size.height > 0 && <Backdrop top={above} width={width} height={height} night={above + size.height} />}
      {children}
    </View>
  );
}

interface BackdropProps {
  top: number;
  width: number;
  height: number;
  /** How far down the sky is plain night, where the stars are. */
  night: number;
}

/** The gradient and its stars, behind the content and past its edges. Decoration, so it takes no touches. */
function Backdrop({ top, width, height, night }: BackdropProps) {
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
        <Group transform={[{ translateX: width / 2 }, { scaleX: width * ELLIPSE_WIDTH }, { scaleY: height }]}>
          <Rect x={-0.5 / ELLIPSE_WIDTH} y={0} width={1 / ELLIPSE_WIDTH} height={1} color={colors.sky} dither>
            <RadialGradient c={{ x: 0, y: 0 }} r={1} colors={[...horizon.colors]} positions={[...horizon.positions]} />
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
  // The margin keeps the lit card under the band's content clear of the dark violet.
  content: { gap: space.s6, marginBottom: space.s9 },
  backdrop: { position: 'absolute', left: -screenGutter },
});
