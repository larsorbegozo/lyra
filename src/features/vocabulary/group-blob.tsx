import { Canvas, Circle, Group, LinearGradient, Path, vec } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { scatterStars } from '@/core/constellation';
import { GroupIconShape } from '@/ui/group-icon';
import { categoryKeyOf, useTheme } from '@/ui/theme';

/** The points of light on a started group's blob: few, faint and round (a four-pointed star means a word, §5). */
const LIGHTS = 7;
const LIGHT_RADII = [1, 1.6, 2.2] as const;
const LIGHT_OPACITIES = [0.25, 0.4, 0.55] as const;
/** The echo of the blob's edge: this far beyond it, this see-through. */
const ECHO_REACH = 7;
const ECHO_OPACITY = 0.28;

/** The blob's outline, `width` × `height`: straight on the left, its right edge a soft bulge out past the middle. */
function blobPath(width: number, height: number, reach = 0) {
  const w = width - ECHO_REACH + reach;
  return [
    `M0 0 H${w * 0.62}`,
    `C${w * 0.84} 0 ${w} ${height * 0.3} ${w} ${height * 0.55}`,
    `C${w} ${height * 0.8} ${w * 0.86} ${height} ${w * 0.7} ${height}`,
    'H0 Z',
  ].join(' ');
}

/** The card's left side: its rounded corners, so the blob never pokes out of them. */
const leftSide = (width: number, height: number, r: number) =>
  `M${r} 0 H${width} V${height} H${r} A${r} ${r} 0 0 1 0 ${height - r} V${r} A${r} ${r} 0 0 1 ${r} 0 Z`;

/**
 * The blob at the left of a card on Palabras' path (design/DESIGN.md §14 Learn): the category's blob gradient with an
 * echo of its edge, a few points of light and the group's icon, all on one canvas. A group not started gets a sunken
 * blob with the icon as an outline in its color, and no lights. It stretches to the card's height; decoration only.
 */
export function GroupBlob({
  id,
  color,
  icon,
  started,
  corner,
}: {
  id: string;
  color: string | null;
  icon: string | null;
  started: boolean;
  /** The card's corner radius, so the blob follows its rounded left side. */
  corner: number;
}) {
  const { colors, category, size } = useTheme();
  const look = category[categoryKeyOf(color)];
  const width = size.groupBlob;
  const [height, setHeight] = useState<number>(size.groupCardMin);
  const lights = useMemo(
    () =>
      scatterStars(LIGHTS, `palabras-blob-${id}`).map((point, index) => ({
        // Kept to the left part of the blob, clear of its curved edge.
        x: (0.08 + point.x * 0.5) * width,
        y: (0.1 + point.y * 0.8) * height,
        r: LIGHT_RADII[index % LIGHT_RADII.length],
        opacity: LIGHT_OPACITIES[index % LIGHT_OPACITIES.length],
      })),
    [id, width, height],
  );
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
      <Canvas style={StyleSheet.absoluteFill}>
        <Group clip={leftSide(width, height, corner)}>
          {started ? (
            <>
              <Path path={blobPath(width, height, ECHO_REACH)} opacity={ECHO_OPACITY}>
                <LinearGradient start={vec(0, 0)} end={vec(width, height)} colors={[look.fill, look.tile]} />
              </Path>
              <Path path={blobPath(width, height)}>
                <LinearGradient start={vec(0, 0)} end={vec(width, height)} colors={[look.fill, look.tile]} />
              </Path>
              {lights.map((light, index) => (
                <Circle key={index} cx={light.x} cy={light.y} r={light.r} color={colors.onBlob} opacity={light.opacity} />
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
});
