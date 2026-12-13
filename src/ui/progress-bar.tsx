import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { duration, space, spring, useTheme } from './theme';
import type { CategoryColorKey } from './theme';

interface ProgressBarProps {
  /** Share done, from 0 to 1 (clamped). */
  progress: number;
  /** `primary` for a session, `star` for something completed, a category color for a pack. */
  tone: 'primary' | 'star' | 'correct' | CategoryColorKey;
  /** What the bar measures, read by screen readers with the value (for example "3 de 20"). */
  accessibilityLabel: string;
  /** The bar sits straight on the screen's sky, where the usual sunken track cannot be seen. */
  onSky?: boolean;
  /** The empty part's color, where the theme's sunken one cannot be seen: cream paper, a night panel. */
  track?: string;
  /** Where the bar starts when it appears, to fill from there; never beyond `progress`. */
  from?: number;
  /** The games' pixel bar: a lilac-edged track with the fill inside it. */
  framed?: boolean;
  /** The fill lights up for an instant each time it grows, as a session's does. */
  glows?: boolean;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
/** How strong the light on a growing fill gets. */
const GLOW = 0.5;

/** Pill progress bar (design/DESIGN.md §11). The fill moves with `springSettle` on the UI thread. */
export function ProgressBar(props: ProgressBarProps) {
  const { progress, tone, accessibilityLabel, onSky = false, from, glows = false, framed = false, track } = props;
  const { colors, category, radius, size } = useTheme();
  const target = clamp(progress);
  const shown = useSharedValue(Math.min(clamp(from ?? target), target));

  useEffect(() => {
    shown.value = withSpring(target, spring.settle);
  }, [shown, target]);

  const reduceMotion = useReducedMotion();
  const light = useSharedValue(0);
  const before = useRef(target);
  useEffect(() => {
    const grew = target > before.current;
    before.current = target;
    if (!glows || !grew || reduceMotion) return;
    light.set(withSequence(withTiming(GLOW, { duration: duration.instant }), withTiming(0, { duration: duration.slow })));
  }, [glows, light, reduceMotion, target]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${shown.value * 100}%` }));
  const lightStyle = useAnimatedStyle(() => ({ opacity: light.value }));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(target * 100) }}
      style={[
        styles.track,
        { height: framed ? size.progressBarTall : size.progressBarHeight, borderRadius: radius.pill, backgroundColor: track ?? (onSky ? colors.surfaceRaised : colors.surfaceSunken) },
        framed && [styles.framed, { borderColor: colors.border }],
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          { borderRadius: radius.pill, backgroundColor: tone === 'primary' || tone === 'star' || tone === 'correct' ? colors[tone] : category[tone].fill },
          fillStyle,
        ]}
      >
        {glows && <Animated.View style={[styles.fill, { backgroundColor: colors.onPrimary }, lightStyle]} />}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { flex: 1, overflow: 'hidden' },
  fill: { height: '100%' },
  framed: { borderWidth: 1, padding: space.s1 / 2 },
});
