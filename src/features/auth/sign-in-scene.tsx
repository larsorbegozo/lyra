import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authArt, SKETCH_WIDTH } from '@/ui/auth-art';
import { AuthClouds } from '@/ui/auth-clouds';
import { CloseButton } from '@/ui/close-button';
import { MascotSlot } from '@/ui/mascot-slot';
import { screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';

const CLOUDS = [
  { left: -20, top: 92, width: 150, mirrored: false },
  { left: 230, top: -12, width: 180, mirrored: true },
  { left: 310, top: 194, width: 135, mirrored: true },
];

interface SignInSceneProps {
  /** The pixel X, where there is somewhere to close to. */
  close?: { label: string; onPress: () => void };
  children: ReactNode;
}

/**
 * The sign-in look (design/DESIGN.md §14, Cuenta): a night sky with clouds, Lyra sitting alert, the form, and a forest at
 * the foot. Night in both themes. It scrolls when the form and large text do not fit.
 */
export function SignInScene(props: SignInSceneProps) {
  const focused = useIsFocused();
  return (
    <ThemeProvider scheme="signIn">
      {/* A screen covered by another stays mounted, so the light status bar is only asked for while in view. */}
      {focused && <StatusBar style="light" />}
      <Scene {...props} />
    </ThemeProvider>
  );
}

function Scene({ close, children }: SignInSceneProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = width / SKETCH_WIDTH;
  const { loginSky, mountains } = authArt;
  const mountainsHeight = width / mountains.ratio;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {/* Scenery only: hidden from a screen reader and takes no touches. */}
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Image source={loginSky.source} resizeMode="stretch" style={[styles.art, styles.fill]} />
        <AuthClouds at={CLOUDS} scale={scale} />
        <Image source={mountains.source} style={[styles.art, { bottom: 0, width, height: mountainsHeight }]} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.s6, paddingBottom: insets.bottom + mountainsHeight / 2 },
        ]}
      >
        <View style={styles.lyra}>
          <MascotSlot size="lg" pose="curious" />
        </View>
        {children}
      </ScrollView>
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
  lyra: { alignItems: 'center' },
  close: { position: 'absolute', end: screenGutter },
});
