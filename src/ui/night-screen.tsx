import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { StarField } from './star-field';
import { ThemeProvider, useTheme } from './theme';

interface NightScreenProps {
  /** Seeds the star field, so each night screen has its own sky that never moves between visits. */
  seed: string;
  children: ReactNode;
}

/**
 * A night screen (design/DESIGN.md §2, Night screens): the whole screen is the night sky, in light mode too. Everything
 * inside renders with the dark palette, over a still star field, with light status bar content while the screen is the
 * one in view. Children bring no background of their own.
 */
export function NightScreen({ seed, children }: NightScreenProps) {
  return (
    <ThemeProvider scheme="dark">
      <Sky seed={seed}>{children}</Sky>
    </ThemeProvider>
  );
}

function Sky({ seed, children }: NightScreenProps) {
  const { colors } = useTheme();
  // A screen covered by another stays mounted, so the light status bar is only asked for while this one is in view.
  const focused = useIsFocused();
  return (
    <View style={[styles.sky, { backgroundColor: colors.sky }]}>
      {focused && <StatusBar style="light" />}
      <StarField seed={seed} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ sky: { flex: 1 } });
