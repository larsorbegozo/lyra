import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { FitText } from './fit-text';
import { ThemeProvider } from './theme';

const sizeOf = () => StyleSheet.flatten(screen.getByTestId('fit').props.style).fontSize;
const lay = (lines: number) =>
  fireEvent(screen.getByTestId('fit'), 'textLayout', { nativeEvent: { lines: Array(lines).fill({ text: '' }) } });

describe('FitText', () => {
  it('shrinks while it takes more than one line, and stops at the smallest size', async () => {
    await render(
      <ThemeProvider scheme="light">
        <FitText testID="fit" variant="display" minSize={20} />
      </ThemeProvider>,
    );
    expect(sizeOf()).toBe(34);
    await lay(1);
    expect(sizeOf()).toBe(34);

    for (const expected of [30, 26, 22, 20, 20]) {
      await lay(2);
      expect(sizeOf()).toBe(expected);
    }
  });
});
