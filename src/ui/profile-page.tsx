import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CloseButton } from './close-button';
import { screenGutter, space, ThemeProvider, useTheme } from './theme';
import { ThemedText } from './themed-text';

interface ProfilePageProps {
  title: string;
  /** 🔒 What a screen reader calls the close button. */
  closeLabel: string;
  onClose: () => void;
  contentStyle?: StyleProp<ViewStyle>;
  /** Art that stands on the foot of the page, behind the system bar. Without it the page ends with room for that bar. */
  foot?: ReactNode;
  children: ReactNode;
}

/**
 * Perfil and the screens it opens (design/DESIGN.md §14, Pixel-art Perfil): violet night in both themes, the title and the
 * pixel X fixed over content that scrolls. Everything inside renders in this look.
 */
export function ProfilePage(props: ProfilePageProps) {
  const focused = useIsFocused();
  return (
    <ThemeProvider scheme="profile">
      {/* A screen covered by another stays mounted, so the light status bar is only asked for while in view. */}
      {focused && <StatusBar style="light" />}
      <Page {...props} />
    </ThemeProvider>
  );
}

function Page({ title, closeLabel, onClose, contentStyle, foot, children }: ProfilePageProps) {
  const { colors, size } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.bar, { paddingTop: insets.top + space.s2 }]}>
        {/* As wide as the X, so the title stays centered. */}
        <View style={{ width: size.touchMin }} />
        <ThemedText variant="title" accessibilityRole="header" style={styles.title}>
          {title}
        </ThemedText>
        <CloseButton label={closeLabel} onPress={onClose} />
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[contentStyle, foot === undefined && { paddingBottom: insets.bottom + space.s6 }]}
      >
        {children}
        {foot}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  bar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: screenGutter, paddingBottom: space.s2 },
  title: { flex: 1, textAlign: 'center' },
});
