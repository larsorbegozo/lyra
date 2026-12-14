import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { authArt } from '@/ui/auth-art';
import { CloseButton } from '@/ui/close-button';
import { MascotSlot } from '@/ui/mascot-slot';
import { screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';

/** Lars's drawing is this wide; Lyra's area starts this far down it, and is this tall (assets/Lyra-Auth/Redesign). */
const DRAWING_WIDTH = 390;
const LYRA_TOP = 135;
const LYRA_AREA = 112;

interface SignInSceneProps {
  /** The pixel X, where there is somewhere to close to. */
  close?: { label: string; onPress: () => void };
  children: ReactNode;
}

/**
 * The sign-in look (design/DESIGN.md §14, Cuenta): a night sky with stars and clouds, Lyra sitting alert, the form, and a forest at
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
  const scale = width / DRAWING_WIDTH;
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
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top + space.s6, LYRA_TOP * scale), paddingBottom: insets.bottom + footHeight / 2 },
        ]}
      >
        <View style={[styles.lyra, { height: LYRA_AREA * scale }]}>
          <MascotSlot size="signIn" pose="curious" />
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
  lyra: { alignItems: 'center', justifyContent: 'center' },
  close: { position: 'absolute', end: screenGutter },
});
