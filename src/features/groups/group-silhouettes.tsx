import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { duration, space, useTheme } from '@/ui/theme';

/** More than a screen holds, so the rows run past its bottom edge, under the system's bar. */
const ROWS = 12;
/** How faint the silhouettes get at the bottom of a blink. */
const DIM = 0.45;

/**
 * The shapes of a group's part chips and first words, which its screen slides in with while they are not drawn yet
 * (design/DESIGN.md §6). They blink gently, to say something is on its way; with reduce motion they hold still. Flat
 * views under one animated one, so they cost the slide nothing, and nothing for a screen reader.
 */
export function GroupSilhouettes({ parts }: { parts: number }) {
  const { colors, radius, size } = useTheme();
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!reduceMotion) opacity.set(withRepeat(withTiming(DIM, { duration: duration.slow }), -1, true));
  }, [reduceMotion, opacity]);
  const blink = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return (
    <Animated.View
      style={[styles.silhouettes, blink]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={styles.chips}>
        {Array.from({ length: parts }, (_, part) => (
          <View
            key={part}
            style={{ width: size.buttonHeightLarge, height: size.touchMin, borderRadius: radius.pill, backgroundColor: colors.surfaceSunken }}
          />
        ))}
      </View>
      <View style={styles.rows}>
        {Array.from({ length: ROWS }, (_, row) => (
          <View
            key={row}
            style={{ height: size.listRowMin + space.s4, borderRadius: radius.md, backgroundColor: colors.surfaceSunken }}
          />
        ))}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  silhouettes: { gap: space.s4 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
  rows: { gap: space.s2 },
});
