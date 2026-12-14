import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { KeyboardAwareScrollView, KeyboardProvider } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authArt } from '@/ui/auth-art';
import { CloseButton } from '@/ui/close-button';
import { screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';

interface SignInSceneProps {
  /** The pixel X, where there is somewhere to close to. */
  close?: { label: string; onPress: () => void };
  children: ReactNode;
}

/**
 * The sign-in look (design/DESIGN.md §14, Cuenta): a night sky with stars and clouds, the form, and a forest at the foot. Night in both themes. It scrolls when the form and large text do not fit.
 */
export function SignInScene(props: SignInSceneProps) {
  const focused = useIsFocused();
  return (
    <ThemeProvider scheme="signIn">
      {/* A screen covered by another stays mounted, so the light status bar is only asked for while in view. */}
      {focused && <StatusBar style="light" />}
      <KeyboardProvider>
        <Scene {...props} />
      </KeyboardProvider>
    </ThemeProvider>
  );
}

function Scene({ close, children }: SignInSceneProps) {
  const { colors, size } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { signInSky, signInHead, signInFoot } = authArt;
  const footHeight = width / signInFoot.ratio;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Scenery only: hidden from a screen reader and takes no touches. */}
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Image source={signInSky.source} resizeMode="stretch" style={[styles.art, styles.fill]} />
        <Image source={signInHead.source} style={[styles.art, { top: 0, width, height: width / signInHead.ratio }]} />
        <Image source={signInFoot.source} style={[styles.art, { bottom: 0, width, height: footHeight }]} />
      </View>
      {/* Follows the keyboard, keeping the button under the focused field in view. */}
      <KeyboardAwareScrollView
        bottomOffset={size.buttonHeight * 2 + space.s6}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.s2, paddingBottom: insets.bottom + footHeight / 2 },
        ]}
      >
        {children}
      </KeyboardAwareScrollView>
      {close !== undefined && (
        <CloseButton label={close.label} onPress={close.onPress} style={[styles.close, { top: insets.top + space.s2 }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  art: { position: 'absolute' },
  fill: { width: '100%', height: '100%' },
  content: { flexGrow: 1, gap: space.s4, paddingHorizontal: screenGutter },
  close: { position: 'absolute', end: screenGutter },
});
