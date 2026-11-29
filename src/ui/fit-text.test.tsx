import { fireEvent, render, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';

import { FitText } from './fit-text';
import { splitWordFontScaleCaps, ThemeProvider } from './theme';

const sizeOf = () => ReactNative.StyleSheet.flatten(screen.getByTestId('fit').props.style).fontSize;
const layOut = (...texts: string[]) =>
  fireEvent(screen.getByTestId('fit'), 'textLayout', { nativeEvent: { lines: texts.map((text) => ({ text })) } });
const lay = (lines: number) => layOut(...Array<string>(lines).fill(''));
const capOf = () => screen.getByTestId('fit').props.maxFontSizeMultiplier;

async function show(variant: 'display' | 'wordHero') {
  // The largest system font size, so every cap is a step.
  jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({ width: 384, height: 854, scale: 3, fontScale: 3 });
  await render(
    <ThemeProvider scheme="light">
      <FitText testID="fit" variant={variant} />
    </ThemeProvider>,
  );
}

describe('FitText', () => {
  it('shrinks while it takes more than one line, and stops at the smallest size', async () => {
    await render(
      <ThemeProvider scheme="light">
        <FitText testID="fit" variant="display" />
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

  it('lets a title follow the system font size less while a word is still split, one cap at a time', async () => {
    await show('display');
    for (let step = 0; step < 4; step += 1) await layOut('Comunida', 'd');
    expect(sizeOf()).toBe(20);
    expect(capOf()).toBeUndefined();
    for (const cap of [...splitWordFontScaleCaps, 1.15]) {
      await layOut('Comunida', 'd');
      expect(capOf()).toBe(cap);
    }
  });

  it('keeps following the system font size when a title wraps between words, or for a studied word', async () => {
    await show('display');
    for (let step = 0; step < 6; step += 1) await layOut('Borrar ', 'cuenta');
    expect(capOf()).toBeUndefined();

    await show('wordHero');
    for (let step = 0; step < 8; step += 1) await layOut('extraordina', 'ry');
    expect(capOf()).toBeUndefined();
  });
});
