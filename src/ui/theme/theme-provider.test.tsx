import { render, screen } from '@testing-library/react-native';
import { Text, useColorScheme } from 'react-native';

import { darkPalette, invisible, lightPalette } from './colors';
import { ThemeProvider, useTheme } from './theme-provider';

jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ default: jest.fn() }));

function Probe() {
  const theme = useTheme();
  return <Text testID="probe">{`${theme.scheme}:${theme.colors.background}`}</Text>;
}

const mockedScheme = jest.mocked(useColorScheme);

describe('ThemeProvider', () => {
  it('follows the system color scheme', async () => {
    mockedScheme.mockReturnValue('dark');
    await render(<ThemeProvider><Probe /></ThemeProvider>);
    expect(screen.getByTestId('probe')).toHaveTextContent(`dark:${darkPalette.background}`);
  });

  it('falls back to light when the system has no preference', async () => {
    mockedScheme.mockReturnValue(null);
    await render(<ThemeProvider><Probe /></ThemeProvider>);
    expect(screen.getByTestId('probe')).toHaveTextContent(`light:${lightPalette.background}`);
  });

  it('lets a manual choice win over the system', async () => {
    mockedScheme.mockReturnValue('dark');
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
