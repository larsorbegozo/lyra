import { act, fireEvent, screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';

import { AnswerTile } from './answer-tile';
import { renderThemed, schemes } from './render-themed';
import { size, textStyles, splitWordFontScaleCaps } from './theme';

describe('AnswerTile', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each(schemes)('announces its text and reacts to taps when idle (%s)', async (scheme) => {
    const onPress = jest.fn();
    await renderThemed(<AnswerTile text="chaqueta" state="idle" onPress={onPress} />, scheme);
    await fireEvent.press(screen.getByRole('button', { name: 'chaqueta' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['correct', 'chaqueta, correcta'],
    ['wrong', 'chaqueta, incorrecta'],
  ] as const)('says the result out loud, not only with color (%s)', async (state, label) => {
    await renderThemed(<AnswerTile text="chaqueta" state={state} onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: label })).toBeOnTheScreen();
  });

  it('marks the selected tile as selected', async () => {
    await renderThemed(<AnswerTile text="chaqueta" state="selected" onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'chaqueta' })).toBeSelected();
  });

  it('cannot be tapped once the answer is given', async () => {
    const onPress = jest.fn();
    await renderThemed(<AnswerTile text="chaqueta" state="disabled" onPress={onPress} />);
    const tile = screen.getByRole('button', { name: 'chaqueta' });
    await fireEvent.press(tile);
    expect(onPress).not.toHaveBeenCalled();
    expect(tile).toBeDisabled();
  });

  /** Reports how a text was laid out, as the platform does after drawing it. */
  const layOut = (text: string, ...lines: string[]) =>
    act(() => fireEvent(screen.getByText(text), 'textLayout', { nativeEvent: { lines: lines.map((line) => ({ text: line })) } }));
  const expectStyle = (text: string, style: keyof typeof textStyles) =>
    expect(screen.getByText(text)).toHaveStyle({
      fontFamily: textStyles[style].fontFamily,
      fontSize: textStyles[style].fontSize,
    });

  it('steps down when the text needs more than three lines, and starts over for new text', async () => {
    const long = 'una traducción tan larga que necesita más de tres líneas';
    const { rerender } = await renderThemed(<AnswerTile text={long} state="idle" onPress={jest.fn()} />);
    expectStyle(long, 'bodyStrong');

    await layOut(long, 'una ', 'traducción ', 'tan ', 'larga');
    expectStyle(long, 'body');

    await rerender(<AnswerTile text="corta" state="idle" onPress={jest.fn()} />);
    expectStyle('corta', 'bodyStrong');
  });

  it('steps down while a word is split across lines, as far as the smallest style', async () => {
    // The largest system font size, so every cap is a step.
    jest.spyOn(ReactNative, 'useWindowDimensions').mockReturnValue({ width: 384, height: 854, scale: 3, fontScale: 2 });
    await renderThemed(<AnswerTile text="preocupación" state="idle" onPress={jest.fn()} />);
    for (const style of ['body', 'label'] as const) {
      await layOut('preocupación', 'preocupaci', 'ón');
      expectStyle('preocupación', style);
      expect(screen.getByText('preocupación').props.maxFontSizeMultiplier).toBeUndefined();
    }
    // Still split at the smallest style: the tile follows the system font size less, one cap at a time, then stays.
    for (const cap of [...splitWordFontScaleCaps, 1.15]) {
      await layOut('preocupación', 'preocupaci', 'ón');
      expectStyle('preocupación', 'label');
      expect(screen.getByText('preocupación').props.maxFontSizeMultiplier).toBe(cap);
    }
  });

  it.each([
    ['at a space', ['guardar ', 'ahorrar']],
    ['at a slash', ['preocuparse /', 'preocupación']],
    ['between Japanese characters', ['心配する気', '持ち']],
    ['on one line', ['chaqueta']],
  ])('keeps its size when the text wraps %s', async (_where, lines) => {
    const text = lines.join('');
    await renderThemed(<AnswerTile text={text} state="idle" onPress={jest.fn()} />);
    await layOut(text, ...lines);
    expectStyle(text, 'bodyStrong');
  });

  it.each(['idle', 'selected', 'correct', 'wrong', 'disabled'] as const)(
    'keeps the icon space in every state, so answering never changes the text width (%s)',
    async (state) => {
      await renderThemed(<AnswerTile text="guardar / ahorrar / salvar" state={state} onPress={jest.fn()} />);
      expect(screen.getByTestId('answer-tile-icon-slot')).toHaveStyle({ width: size.iconSm });
    },
  );
});
