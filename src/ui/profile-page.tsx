import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import forest from '../../assets/profile/forest.png';

import { AmbientScope } from './ambient-scope';
import { CloseButton } from './close-button';
import { ProfileBackdrop } from './profile-backdrop';
import { profileFade, profileSky, screenGutter, space, ThemeProvider, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface ProfilePageProps {
  title: string;
  /** 🔒 What a screen reader calls the close button. */
  closeLabel: string;
  onClose: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  /** False for a screen that brings its own clouds. */
  clouds?: boolean;
  children: ReactNode;
}

/**
 * Perfil and the screens it opens (design/DESIGN.md §14, Pixel-art Perfil): violet night in both themes, the title and the
 * pixel X fixed over content that scrolls, the forest at the foot, under a sky that moves.
 * Everything inside renders in this look.
 */
export function ProfilePage(props: ProfilePageProps) {
  const focused = useIsFocused();
  return (
    <ThemeProvider scheme="profile">
      {/* A screen covered by another stays mounted, so the light status bar is only asked for while in view. */}
      {focused && <StatusBar style="light" />}
      <AmbientScope>
        <Page {...props} />
      </AmbientScope>
    </ThemeProvider>
  );
}

function Page({ title, closeLabel, onClose, contentStyle, clouds = true, children }: ProfilePageProps) {
  const { colors, size } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, styles.sky, { backgroundColor: colors.background }]}>
      <ProfileBackdrop clouds={clouds} />
      <View style={[styles.bar, { paddingTop: insets.top + space.s2 }]}>
        {/* As wide as the X, so the title stays centered. */}
        <View style={{ width: size.touchMin }} />
        <ThemedText variant="title" accessibilityRole="header" style={styles.title}>
          {title}
        </ThemedText>
        <CloseButton label={closeLabel} onPress={onClose} />
      </View>
      <View style={styles.page}>
        <ScrollView
          // A bounce would pull the forest off the bottom edge and show bare sky under it.
          bounces={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scroll}
        >
          <View style={[styles.content, contentStyle]}>{children}</View>
          {/* Behind the system bar: at the end of a long page, at the bottom of the screen on a short one. */}
          <Image source={forest} style={styles.forest} />
        </ScrollView>
        {/* What scrolls away melts into the sky under the title instead of being cut by it. */}
        <View pointerEvents="none" style={styles.fade} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  sky: { experimental_backgroundImage: profileSky },
  page: { flex: 1 },
  // As tall as the fade, so nothing at rest sits under it.
  scroll: { flexGrow: 1, paddingTop: space.s6 },
  fade: { position: 'absolute', top: 0, left: 0, right: 0, height: space.s6, experimental_backgroundImage: profileFade.top },
  content: { paddingBottom: space.s4 },
  forest: { width: '100%', height: undefined, aspectRatio: 390 / 96, marginTop: 'auto' },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: screenGutter, paddingBottom: space.s2 },
  title: { flex: 1, textAlign: 'center' },
});
