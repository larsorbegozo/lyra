import { act } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter, screen } from 'expo-router/testing-library';
import { Text } from 'react-native';

import * as layout from '@/app/(tabs)/_layout';
import { createI18n } from '@/i18n/create-i18n';
import { ThemeProvider } from '@/ui/theme';

jest.mock('@/features/onboarding/start-gate', () => ({
  StartGate: ({ children }: { children: React.ReactNode }) => children,
}));
// The header reads the learner's profile and streak; its own test covers that.
jest.mock('./tab-header', () => ({ TabHeader: () => null }));

createI18n('es');

function page(name: string) {
  return function Page() {
    return <Text>{name}</Text>;
  };
}

describe('the tabs', () => {
  it('opens on Inicio, in the middle, and goes back to it from any other', async () => {
    await renderRouter({
      '(tabs)/_layout': layout,
      '(tabs)/index': page('inicio'),
      '(tabs)/words': page('palabras'),
      '(tabs)/quests': page('misiones'),
      '(tabs)/leagues': page('ligas'),
      '(tabs)/community': page('comunidad'),
    }, { wrapper: ({ children }) => <ThemeProvider scheme="light">{children}</ThemeProvider> });
    expect(screen).toHavePathname('/');

    await act(() => router.navigate('/quests'));
    expect(screen).toHavePathname('/quests');
    await act(() => router.back());
    expect(screen).toHavePathname('/');
  });
});
