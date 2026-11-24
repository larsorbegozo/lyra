import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import '@/i18n';
import { DatabaseProvider } from '@/features/startup/database-provider';
import { fontAssets, ThemeProvider } from '@/ui/theme';

// Keep the splash screen up until the fonts are ready, so no text appears in a fallback font first.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const fontsSettled = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (fontError) console.error('The fonts could not be loaded; text uses the system font.', fontError);
    if (fontsSettled) SplashScreen.hideAsync();
  }, [fontError, fontsSettled]);

  if (!fontsSettled) return null;

  return (
    <ThemeProvider>
      <DatabaseProvider>
        <Stack />
      </DatabaseProvider>
    </ThemeProvider>
  );
}
