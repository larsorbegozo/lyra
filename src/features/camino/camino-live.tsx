import { Canvas, Circle, Group, Path } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import { Easing, useDerivedValue, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { useTheme } from '@/ui/theme';

import { ABOVE, BELOW, LIFT, NEXT_THICK, PIN_PATH, tileFaces, tilePosition } from './iso-geometry';

/**
 * The only part of the path that moves: the pin bounces on the next step, the tile it stands on pulses and the gift
 * sparkles, in a loop. Everything else is drawn once. With reduce motion the pin stands still and the rest is not drawn.
 */
export function CaminoLive({ slots, start, nextIndex, width, height, animate, hasGift }: { hasGift: boolean; slots: number; start: number; nextIndex: number; width: number; height: number; animate: boolean }) {
  const { colors } = useTheme();
  const bounce = useSharedValue(0);
  const loop = useSharedValue(0);
  useEffect(() => {
    if (!animate) return;
    bounce.value = withRepeat(withTiming(-9, { duration: 450, easing: Easing.out(Easing.quad) }), -1, true);
    loop.value = withRepeat(withTiming(1, { duration: 1800, easing: Easing.linear }), -1, false);
  }, [animate, bounce, loop]);
  const now = tilePosition(start, slots, nextIndex, width);
  const nowY = now.cy - LIFT;
  const pinTransform = useDerivedValue(() => [{ translateX: now.cx }, { translateY: nowY - 6 + bounce.value }, { scale: 0.8 }]);
  const pulse = useDerivedValue(() => 0.15 + 0.45 * Math.abs(Math.sin(loop.value * Math.PI * 2)));
  const gift = tilePosition(start, slots, slots - 1, width);
  return (
    <Canvas style={{ position: 'absolute', top: -ABOVE, left: 0, width, height: height + ABOVE + BELOW }} pointerEvents="none">
      <Group transform={[{ translateY: ABOVE }]}>
        {animate ? <Path path={tileFaces(now.cx, nowY, NEXT_THICK).top} color={colors.onPrimary} opacity={pulse} /> : null}
        <Group transform={pinTransform}>
          <Path path={PIN_PATH} color={colors.surface} />
          <Path path={PIN_PATH} color={colors.primary} style="stroke" strokeWidth={3} />
          <Circle cx={0} cy={-33} r={11} color={colors.primary} />
          <Circle cx={-4.5} cy={-34} r={2.2} color={colors.onPrimary} />
          <Circle cx={4.5} cy={-34} r={2.2} color={colors.onPrimary} />
        </Group>
        {animate && hasGift
          ? [0, 1, 2, 3, 4, 5].map((k) => <Sparkle key={k} angle={(k * Math.PI) / 3} cx={gift.cx} cy={gift.cy - 16} progress={loop} color={colors.star} />)
          : null}
      </Group>
    </Canvas>
  );
}

function Sparkle({ angle, cx, cy, progress, color }: { angle: number; cx: number; cy: number; progress: SharedValue<number>; color: string }) {
  const x = useDerivedValue(() => cx + Math.cos(angle) * progress.value * 34);
  const y = useDerivedValue(() => cy + Math.sin(angle) * progress.value * 34 - progress.value * 8);
  const alpha = useDerivedValue(() => 1 - progress.value);
  return <Circle cx={x} cy={y} r={3.2} color={color} opacity={alpha} />;
}
