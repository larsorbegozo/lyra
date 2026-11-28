// Test helper: renders UI the way the app does (theme, safe area), in a chosen color scheme. Used only by tests.
import { render } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createI18n } from '@/i18n/create-i18n';

import { ThemeProvider } from './theme';
import type { ColorScheme } from './theme';

const metrics = { frame: { x: 0, y: 0, width: 400, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 24 } };

createI18n('es');

export function renderThemed(ui: ReactElement, scheme: ColorScheme = 'light') {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <GestureHandlerRootView>
      <SafeAreaProvider initialMetrics={metrics}>
        <ThemeProvider scheme={scheme}>{children}</ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
  return render(ui, { wrapper });
}

export const schemes: readonly ColorScheme[] = ['light', 'dark'];
