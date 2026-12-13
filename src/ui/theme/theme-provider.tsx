import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import type { ColorScheme } from './colors';
import { darkTheme, gameTheme, lightTheme, profileTheme, resultsTheme, signInTheme, welcomeTheme } from './theme';
import type { Theme } from './theme';

const ThemeContext = createContext<Theme | null>(null);

interface ThemeProviderProps {
  /** A manual choice (the settings override), or the games', results', Perfil's, welcome's or sign-in's look. Without it, the theme follows the system. */
  scheme?: ColorScheme | 'game' | 'results' | 'profile' | 'welcome' | 'signIn';
  children: ReactNode;
}

/** Gives every component below it the theme for the system color scheme (or the manual override). */
export function ThemeProvider({ scheme, children }: ThemeProviderProps) {
  const system = useColorScheme();
  const active = scheme ?? system ?? 'light';
  const theme = { game: gameTheme, results: resultsTheme, profile: profileTheme, welcome: welcomeTheme, signIn: signInTheme, dark: darkTheme, light: lightTheme }[active];
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** The current theme. Only usable below `ThemeProvider`. */
export function useTheme(): Theme {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider.');
  return value;
}
