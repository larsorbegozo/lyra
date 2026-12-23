import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';

import type { ColorScheme } from './colors';
import { darkTheme, gameTheme, lightTheme, profileTheme, resultsTheme, signInTheme, onboardingTheme } from './theme';
import type { Theme } from './theme';

const ThemeContext = createContext<Theme | null>(null);

interface ThemeProviderProps {
  /** A part's own look: light paper, or the games', results', Perfil's, onboarding's or sign-in's. Without it, the app is dark. */
  scheme?: ColorScheme | 'game' | 'results' | 'profile' | 'onboarding' | 'signIn';
  children: ReactNode;
}

/** Gives every component below it the app's dark theme, or the look asked for. */
export function ThemeProvider({ scheme = 'dark', children }: ThemeProviderProps) {
  const theme = { game: gameTheme, results: resultsTheme, profile: profileTheme, onboarding: onboardingTheme, signIn: signInTheme, dark: darkTheme, light: lightTheme }[scheme];
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** The current theme. Only usable below `ThemeProvider`. */
export function useTheme(): Theme {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider.');
  return value;
}
