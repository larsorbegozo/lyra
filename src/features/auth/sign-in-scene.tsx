import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import close from '../../../assets/profile/close.png';

import { authArt } from '@/ui/auth-art';
import { MascotSlot } from '@/ui/mascot-slot';
import { PressDown } from '@/ui/press-down';
import { screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';

/** The sketch's width; the clouds' offsets are on it and scale with the screen. */
const SKETCH = 400;
const CLOUDS = [
  { left: -20, top: 92, width: 150, mirrored: false },
  { left: 230, top: -12, width: 180, mirrored: true },
  { left: 310, top: 194, width: 135, mirrored: true },
];
const CLOSE = 36;

interface SignInSceneProps {
  /** 🔒 What a screen reader calls the close button. Without `onClose` there is none. */
  closeLabel?: string;
  onClose?: () => void;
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

function Scene({ closeLabel, onClose, children }: SignInSceneProps) {
  const { colors, size } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = width / SKETCH;
  const { loginSky, mountains, cloud } = authArt;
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
        {CLOUDS.map((at) => (
          <Image
            key={at.left}
            source={cloud.source}
            style={[
              styles.art,
              {
                left: at.left * scale,
                top: at.top * scale,
                width: at.width * scale,
                height: (at.width * scale) / cloud.ratio,
                transform: [{ scaleX: at.mirrored ? -1 : 1 }],
              },
            ]}
          />
        ))}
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
      {onClose !== undefined && (
        <PressDown
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={closeLabel}
          style={[styles.close, { top: insets.top + space.s2 }]}
          surfaceStyle={() => [styles.center, { width: size.touchMin, height: size.touchMin }]}
        >
          <Image source={close} style={{ width: CLOSE, height: CLOSE }} />
        </PressDown>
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
  center: { alignItems: 'center', justifyContent: 'center' },
});
