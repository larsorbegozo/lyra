import { Canvas, Circle, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';

import { scenePines, sceneRidges } from './night-scene-shapes';
import type { Pine, Ridge } from './night-scene-shapes';
import { StarField } from './star-field';
import { nightScene, useTheme } from './theme';

/** Fewer stars than a night screen: the scene's mountains cover most of the field. */
const STARS = 48;
const RIDGE_COLORS = { far: nightScene.ridgeFar, middle: nightScene.ridgeMiddle, near: nightScene.ridgeNear } as const;
/** Where the sky stops being sky and meets the ridges, as a share of the height. */
const HORIZON = 0.33;
/** Where the ground has faded fully into the screen's background. */
const GROUND_SOLID = 0.62;

const ridgePath = ({ points, floor }: Ridge) => {
  const path = Skia.PathBuilder.Make();
  path.moveTo(points[0].x, floor);
  for (const point of points) path.lineTo(point.x, point.y);
  path.lineTo(points[points.length - 1].x, floor);
  return path.close().detach();
};

/** All the pines as one path: three tiers each, narrowing upward, on a short trunk. */
const pinesPath = (pines: Pine[]) => {
  const path = Skia.PathBuilder.Make();
  for (const { x, y, size } of pines) {
    for (let tier = 0; tier < 3; tier += 1) {
      const half = (size * (1 - tier * 0.28)) / 2;
      const top = y - size * (0.55 + tier * 0.4);
      const bottom = y - size * tier * 0.4;
      path.moveTo(x, top);
      path.lineTo(x + half, bottom);
      path.lineTo(x - half, bottom);
      path.close();
    }
  }
  return path.detach();
};

/**
 * The night behind the five tabs (design/REDESIGN-2026-12.md): a violet sky with a moon, stars, three ridges and pines,
 * fading into the screen's background below so content on the ground stays readable. Painted once, nothing animates.
 * Decoration, so it takes no touches and screen readers skip it. Use it inside the dark theme.
 */
export function NightScene() {
  const { colors } = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const shapes = useMemo(
    () => ({
      ridges: sceneRidges(width, height).map((ridge) => ({ name: ridge.name, path: ridgePath(ridge) })),
      pines: pinesPath(scenePines(width, height)),
    }),
    [width, height],
  );

  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(event: LayoutChangeEvent) => setSize(event.nativeEvent.layout)}
    >
      {height > 0 && (
        <>
          <Canvas style={StyleSheet.absoluteFill}>
            <Rect x={0} y={0} width={width} height={height * GROUND_SOLID} color={nightScene.skyTop}>
              <LinearGradient
                start={vec(0, 0)}
                end={vec(0, height * HORIZON)}
                colors={[nightScene.skyTop, nightScene.skyMiddle, nightScene.skyHorizon]}
              />
            </Rect>
            <Circle cx={width * 0.86} cy={height * 0.215} r={width * 0.11} color={nightScene.moonGlow} />
            <Circle cx={width * 0.86} cy={height * 0.215} r={width * 0.06} color={nightScene.moon} />
          </Canvas>
          <StarField seed="tabs" count={STARS} />
          <Canvas style={StyleSheet.absoluteFill}>
            {shapes.ridges.map(({ name, path }) => (
              <Path key={name} path={path} color={RIDGE_COLORS[name]} />
            ))}
            <Path path={shapes.pines} color={nightScene.pine} />
            {/* The ground: clear at the ridges' feet, the page's background from here down. */}
            <Rect x={0} y={height * HORIZON} width={width} height={height * (1 - HORIZON)} color={colors.background}>
              <LinearGradient
                start={vec(0, height * HORIZON)}
                end={vec(0, height * GROUND_SOLID)}
                colors={[nightScene.groundClear, colors.background]}
              />
            </Rect>
          </Canvas>
        </>
      )}
    </View>
  );
}
