import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';

import { darkPalette, invisible, lightPalette } from './colors';
import { ThemeProvider, useTheme } from './theme-provider';

function Probe() {
  const theme = useTheme();
  return <Text testID="probe">{`${theme.scheme}:${theme.colors.background}`}</Text>;
}

describe('ThemeProvider', () => {
  it('is dark unless a look is asked for', async () => {
    await render(<ThemeProvider><Probe /></ThemeProvider>);
    expect(screen.getByTestId('probe')).toHaveTextContent(`dark:${darkPalette.background}`);
  });

  it('gives the look asked for', async () => {
    await render(<ThemeProvider scheme="light"><Probe /></ThemeProvider>);
    expect(screen.getByTestId('probe')).toHaveTextContent(`light:${lightPalette.background}`);
  });

  it('refuses to be used outside the provider', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(<Probe />)).rejects.toThrow('useTheme must be used inside ThemeProvider');
  });
});

describe('invisible', () => {
  it('keeps the color channels so a fade from it never passes through gray', () => {
    expect(invisible('#ECEAFD')).toBe('#ECEAFD00');
    expect(invisible(lightPalette.primarySoft).slice(0, 7)).toBe(lightPalette.primarySoft);
  });
});
