import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { StarField } from './star-field';
import { duration, ThemeProvider, useTheme } from './theme';

interface NightScreenProps {
  /** Seeds the star field, so each night screen has its own sky that never moves between visits. */
  seed: string;
  /**
   * The sky fades in over what was behind it, for a screen that turns to night where it stands (the study screen when
   * its results appear). An opacity fade, which reduce motion keeps (design/DESIGN.md §6).
   */
  fadeIn?: boolean;
  children: ReactNode;
}

const skyFade = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

/**
 * A night screen (design/DESIGN.md §2, Night screens): the whole screen is the night sky, in light mode too. Everything
 * inside renders with the dark palette, over a still star field, with light status bar content while the screen is the
 * one in view. Children bring no background of their own.
 */
export function NightScreen({ seed, fadeIn = false, children }: NightScreenProps) {
  return (
    <ThemeProvider scheme="dark">
      <Sky seed={seed} fadeIn={fadeIn}>
        {children}
      </Sky>
    </ThemeProvider>
  );
}

interface SkyProps {
  seed: string;
  fadeIn: boolean;
  children: ReactNode;
}

function Sky({ seed, fadeIn, children }: SkyProps) {
  const { colors } = useTheme();
  // A screen covered by another stays mounted, so the light status bar is only asked for while this one is in view.
  const focused = useIsFocused();
  return (
    <View style={styles.screen}>
      {focused && <StatusBar style="light" />}
      <Animated.View entering={fadeIn ? skyFade : undefined} style={[styles.sky, { backgroundColor: colors.sky }]}>
        <StarField seed={seed} />
      </Animated.View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  sky: StyleSheet.absoluteFill,
});
