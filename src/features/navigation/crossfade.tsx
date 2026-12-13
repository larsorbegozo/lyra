import type { ReactNode } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

interface CrossfadeProps {
  /** From 0 (only the resting look shows) to 1 (only the active one). */
  shown: Animated.AnimatedInterpolation<number>;
  /** Draws each look. Both are the same size: the active one lies over the resting one. */
  children: (active: boolean) => ReactNode;
  /** Names the layer of the active look, so a test can read how much of it shows. */
  testID?: string;
}

/**
 * Two looks of one thing, faded into each other by an animated value. It is React Native's `Animated`, not Reanimated,
 * because that is what the tab pager reports its position with; with the native driver nothing runs on the JS thread.
 * Both looks stay mounted and neither ever changes: only opacity does. On Android a background added to a mounted view
 * was drawn without its rounded corners.
 */
export function Crossfade({ shown, children, testID }: CrossfadeProps) {
  const hidden = shown.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  return (
    <View>
      <Animated.View style={[styles.layer, { opacity: hidden }]}>{children(false)}</Animated.View>
      <Animated.View testID={testID} style={[StyleSheet.absoluteFill, styles.layer, { opacity: shown }]}>
        {children(true)}
      </Animated.View>
    </View>
  );
}

/** A decoration that fades in with `shown` (a tab's mark behind its icon): a whole layer, like the looks above. */
export function FadeLayer({ shown, style, children }: { shown: CrossfadeProps['shown']; style: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <Animated.View pointerEvents="none" style={[style, { opacity: shown }]}>
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({ layer: { alignItems: 'center' } });
