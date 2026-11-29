import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import '@/i18n';
import { ReminderRunner } from '@/features/reminders/reminder-runner';
import { DatabaseProvider } from '@/features/startup/database-provider';
import { SyncRunner } from '@/features/sync/sync-runner';
import { fontAssets, ThemeProvider, useTheme } from '@/ui/theme';

// Keep the splash screen up until the fonts are ready, so no text appears in a fallback font first.
SplashScreen.preventAutoHideAsync();

/**
 * The navigator, painted in Lyra's colors. Its own theme is white (light) or near-black, and that shows behind and
 * between screens while they slide: a white flash when going back in light mode, a glare in dark mode. Both the
 * navigator's theme and every screen's backdrop take the app's background instead.
 */
function ThemedStack() {
  const { colors, scheme } = useTheme();
  // The app's root view sits behind every screen. While a screen is detached or sliding away it is the only thing in
  // view, and its default is white, which flashed across the whole screen when going back.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => undefined);
  }, [colors.background]);
  const navigationTheme = {
    ...DefaultTheme,
    dark: scheme === 'dark',
    colors: {
      ...DefaultTheme.colors,
      background: colors.background,
      card: colors.background,
      text: colors.text,
      border: colors.border,
      primary: colors.primary,
    },
  };
  return (
    <NavigationThemeProvider value={navigationTheme}>
      {/* Status bar icons follow the app's theme, which may not be the phone's. Mounted before the screens, so a night
          screen's own light bar wins while it is in view. */}
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          // A screen opens over the one below instead of replacing it, so that one stays attached and painted. With
          // the default push Android detaches the screen below and attaches it again when going back, and it is the
          // lists of Skia icons that make that slow: the screen left vanished and the root background showed until
          // the one returned to was drawn. The screens are opaque, so nothing shows through.
          headerShown: false,
          presentation: 'transparentModal',
          animation: 'slide_from_bottom',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {/* The tabs are the bottom of the stack: there is nothing under them to open over. */}
        <Stack.Screen name="(tabs)" options={{ presentation: 'card' }} />
      </Stack>
    </NavigationThemeProvider>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const fontsSettled = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (fontError) console.error('The fonts could not be loaded; text uses the system font.', fontError);
    if (fontsSettled) SplashScreen.hideAsync();
  }, [fontError, fontsSettled]);

  if (!fontsSettled) return null;

  return (
    // Gestures (swiping between parts) only work below this view.
    <GestureHandlerRootView>
      <ThemeProvider>
        <DatabaseProvider>
          <SyncRunner />
          <ReminderRunner />
          <ThemedStack />
        </DatabaseProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
