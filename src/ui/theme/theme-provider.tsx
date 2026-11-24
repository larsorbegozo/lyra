import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import type { ColorScheme } from './colors';
import { darkTheme, lightTheme } from './theme';
import type { Theme } from './theme';

const ThemeContext = createContext<Theme | null>(null);

interface ThemeProviderProps {
  /** A manual choice (the settings override). Without it, the theme follows the system. */
  scheme?: ColorScheme;
  children: ReactNode;
}

/** Gives every component below it the theme for the system color scheme (or the manual override). */
export function ThemeProvider({ scheme, children }: ThemeProviderProps) {
  const system = useColorScheme();
  const active = scheme ?? system ?? 'light';
  return <ThemeContext.Provider value={active === 'dark' ? darkTheme : lightTheme}>{children}</ThemeContext.Provider>;
}

/** The current theme. Only usable below `ThemeProvider`. */
export function useTheme(): Theme {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside ThemeProvider.');
  return value;
}
