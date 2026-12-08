import { Canvas, Circle, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { GroupIconShape } from '@/ui/group-icon';
import { categoryKeyOf, useTheme } from '@/ui/theme';
import { PULSE_LOW, usePulse } from '@/ui/use-ambient-pulse';

/**
 * The points of light on a started group's blob: few, faint and round (a four-pointed star means a word, §5). Placed by
 * hand in shares of the blob, clear of its icon, its curved edge and each other.
 */
const LIGHTS = [
  { x: 0.1, y: 0.28, r: 1, opacity: 0.4 },
  { x: 0.28, y: 0.14, r: 2.2, opacity: 0.4 },
  { x: 0.55, y: 0.12, r: 1, opacity: 0.55 },
  { x: 0.09, y: 0.58, r: 1.6, opacity: 0.25 },
  { x: 0.3, y: 0.86, r: 1, opacity: 0.55 },
  { x: 0.52, y: 0.83, r: 2.2, opacity: 0.4 },
  { x: 0.68, y: 0.7, r: 1.6, opacity: 0.25 },
] as const;
/** The echo of the blob's edge: this far beyond it, this see-through. */
const ECHO_REACH = 7;
const ECHO_OPACITY = 0.32;

/** The blob's outline, `width` × `height`: straight on the left, its right edge a soft bulge out past the middle. */
function blobPath(width: number, height: number, reach = 0, from = 0) {
  const w = width - ECHO_REACH + reach;
  return [
    `M${from} 0 H${w * 0.62}`,
    `C${w * 0.84} 0 ${w} ${height * 0.3} ${w} ${height * 0.55}`,
    `C${w} ${height * 0.8} ${w * 0.86} ${height} ${w * 0.7} ${height}`,
    `H${from} Z`,
  ].join(' ');
}

/** The card's left side: its rounded corners, so the blob never pokes out of them. */
const leftSide = (width: number, height: number, r: number) =>
  `M${r} 0 H${width} V${height} H${r} A${r} ${r} 0 0 1 0 ${height - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;

/**
 * The blob at the left of a card on Palabras' path (design/DESIGN.md §14 Learn): the category's blob gradient with an
 * echo of its edge that pulses outward, a few points of light and the group's icon, all on one canvas. A group not started gets a sunken
 * blob with the icon as an outline in its color, and no lights. It stretches to the card's height; decoration only.
 */
export function GroupBlob({
  color,
  icon,
  started,
  lit,
  corner,
}: {
  color: string | null;
  icon: string | null;
  started: boolean;
  /** Whether it wears its points of light: a completed group's has twinkles over it instead. */
  lit: boolean;
  /** The card's corner radius, so the blob follows its rounded left side. */
  corner: number;
}) {
  const { colors, category, size } = useTheme();
  const look = category[categoryKeyOf(color)];
  const width = size.groupBlob;
  const [height, setHeight] = useState<number>(size.groupCardMin);
  const pulse = usePulse(started);
  // At full strength the echo reaches all the way out; at the pulse's low it has drawn back under the blob.
  const echo = useAnimatedStyle(() => ({
    transform: [{ translateX: ((pulse.get() - 1) / (1 - PULSE_LOW)) * ECHO_REACH }],
  }));
  const iconSide = size.groupIcon;
  const iconAt = { x: width * 0.42 - iconSide / 2, y: (height - iconSide) / 2 };

  return (
    <View
      style={[styles.blob, { width }]}
      onLayout={(event: LayoutChangeEvent) => setHeight(event.nativeEvent.layout.height)}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {started && (
        // A canvas of its own, drawn once: the pulse only slides it. It starts past the card's rounded corner, under
        // the blob, so sliding never shows it there.
        <Animated.View style={[StyleSheet.absoluteFill, styles.echo, echo]}>
          <Canvas style={StyleSheet.absoluteFill}>
            <Path path={blobPath(width, height, ECHO_REACH, corner)}>
              <LinearGradient start={vec(0, 0)} end={vec(width, height)} colors={[look.fill, look.tile]} />
            </Path>
          </Canvas>
        </Animated.View>
      )}
      <Canvas style={StyleSheet.absoluteFill}>
        <Group clip={leftSide(width, height, corner)}>
          {started ? (
            <>
              <Path path={blobPath(width, height)}>
                <LinearGradient start={vec(0, 0)} end={vec(width, height)} colors={[look.fill, look.tile]} />
              </Path>
              {lit &&
                LIGHTS.map((light) => (
                  <Circle
                    key={light.x}
                    cx={light.x * width}
                    cy={light.y * height}
                    r={light.r}
                    color={colors.onBlob}
                    opacity={light.opacity}
                  />
                ))}
            </>
          ) : (
            <Path path={blobPath(width, height)} color={colors.surfaceSunken} />
          )}
          <Group transform={[{ translateX: iconAt.x }, { translateY: iconAt.y }]}>
            <GroupIconShape name={icon} color={started ? colors.onBlob : look.fill} outline={!started} side={iconSide} />
          </Group>
        </Group>
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { alignSelf: 'stretch' },
  echo: { opacity: ECHO_OPACITY },
});
