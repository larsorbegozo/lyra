import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { Easing, useDerivedValue, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { pointedStar, UP } from './pointed-star';
import { useTheme } from './theme';

// The missions screen's medal (design/DESIGN.md §14, Session results): a ring that draws itself, then a check for a quest
// or a gold star for an achievement, then a few sparks.

const GRID = 32;
const RING = 'M16 4 A12 12 0 1 1 15.99 4';
const CHECK = 'M10 16.5 L14.5 21 L22.5 11.5';
const STAR = pointedStar(4, 9, 2.8, UP, 16);
const DRAW_MS = 1300;
const SPARKS = 10;

function clamp(value: number, from: number, to: number): number {
  'worklet';
  return Math.min(1, Math.max(0, (value - from) / (to - from)));
}

function Spark({ index, progress, color }: { index: number; progress: SharedValue<number>; color: string }) {
  const angle = (index / SPARKS) * Math.PI * 2 + 0.3;
  const out = useDerivedValue(() => clamp(progress.value, 0.62, 1));
  const cx = useDerivedValue(() => 16 + Math.cos(angle) * (13 + out.value * 3));
  const cy = useDerivedValue(() => 16 + Math.sin(angle) * (13 + out.value * 3));
  const opacity = useDerivedValue(() => (out.value === 0 ? 0 : 1 - out.value));
  return <Circle cx={cx} cy={cy} r={0.7} color={color} opacity={opacity} />;
}

/** The medal of something completed, drawing itself once. With reduce motion it is the finished medal. */
export function CompletionMedal({ kind, size }: { kind: 'check' | 'star'; size: number }) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    progress.set(withTiming(1, { duration: DRAW_MS, easing: Easing.inOut(Easing.cubic) }));
  }, [reduceMotion, progress]);

  const ring = useDerivedValue(() => clamp(progress.value, 0, 0.55));
  const glyph = useDerivedValue(() => clamp(progress.value, 0.45, 0.75));
  const fill = useDerivedValue(() => clamp(progress.value, 0.5, 0.8));

  return (
    <Canvas style={{ width: size, height: size }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Group transform={[{ scale: size / GRID }]}>
        <Circle cx={16} cy={16} r={12} color={colors.star} opacity={useDerivedValue(() => fill.value * 0.18)} />
        <Path path={RING} color={colors.star} style="stroke" strokeWidth={1.6} strokeCap="round" start={0} end={ring} />
        {kind === 'check' ? (
          <Path path={CHECK} color={colors.star} style="stroke" strokeWidth={2} strokeCap="round" strokeJoin="round" start={0} end={glyph} />
        ) : (
          <Path path={STAR} color={colors.star} opacity={glyph} />
        )}
        {Array.from({ length: SPARKS }, (_, index) => (
          <Spark key={index} index={index} progress={progress} color={colors.star} />
        ))}
      </Group>
    </Canvas>
  );
}
