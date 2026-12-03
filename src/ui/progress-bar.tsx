import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { spring, useTheme } from './theme';
import type { CategoryColorKey } from './theme';

interface ProgressBarProps {
  /** Share done, from 0 to 1 (clamped). */
  progress: number;
  /** `primary` for a session, `star` for something completed, a category color for a pack. */
  tone: 'primary' | 'star' | CategoryColorKey;
  /** What the bar measures, read by screen readers with the value (for example "3 de 20"). */
  accessibilityLabel: string;
  /** The bar sits straight on the screen's sky, where the usual sunken track cannot be seen. */
  onSky?: boolean;
  /** The thicker bar of the quest of the day. */
  tall?: boolean;
  /** Where the bar starts when it appears, to fill from there; never beyond `progress`. */
  from?: number;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Pill progress bar (design/DESIGN.md §11). The fill moves with `springSettle` on the UI thread. */
export function ProgressBar({ progress, tone, accessibilityLabel, onSky = false, tall = false, from }: ProgressBarProps) {
  const { colors, category, radius, size } = useTheme();
  const target = clamp(progress);
  const shown = useSharedValue(Math.min(clamp(from ?? target), target));

  useEffect(() => {
    shown.value = withSpring(target, spring.settle);
  }, [shown, target]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${shown.value * 100}%` }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(target * 100) }}
      style={[styles.track, { height: tall ? size.progressBarTall : size.progressBarHeight, borderRadius: radius.pill, backgroundColor: onSky ? colors.surfaceRaised : colors.surfaceSunken }]}
    >
      <Animated.View
        style={[
          styles.fill,
          { borderRadius: radius.pill, backgroundColor: tone === 'primary' || tone === 'star' ? colors[tone] : category[tone].fill },
          fillStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flex: 1, overflow: 'hidden' },
  fill: { height: '100%' },
});
