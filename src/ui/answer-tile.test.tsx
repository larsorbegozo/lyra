import { act, fireEvent, screen } from '@testing-library/react-native';

import { AnswerTile } from './answer-tile';
import { renderThemed, schemes } from './render-themed';
import { size, textStyles } from './theme';

describe('AnswerTile', () => {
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

  it('steps down from bodyStrong to body when the text needs more than three lines, and starts over for new text', async () => {
    const long = 'una traducción tan larga que necesita más de tres líneas';
    const { rerender } = await renderThemed(<AnswerTile text={long} state="idle" onPress={jest.fn()} />);
    const text = screen.getByText(long);
    expect(text).toHaveStyle({ fontFamily: textStyles.bodyStrong.fontFamily });

    await act(() => fireEvent(text, 'textLayout', { nativeEvent: { lines: [{}, {}, {}, {}] } }));
    expect(screen.getByText(long)).toHaveStyle({ fontFamily: textStyles.body.fontFamily });

    await rerender(<AnswerTile text="corta" state="idle" onPress={jest.fn()} />);
    expect(screen.getByText('corta')).toHaveStyle({ fontFamily: textStyles.bodyStrong.fontFamily });
  });

  it.each(['idle', 'selected', 'correct', 'wrong', 'disabled'] as const)(
    'keeps the icon space in every state, so answering never changes the text width (%s)',
    async (state) => {
      await renderThemed(<AnswerTile text="guardar / ahorrar / salvar" state={state} onPress={jest.fn()} />);
      expect(screen.getByTestId('answer-tile-icon-slot')).toHaveStyle({ width: size.iconSm });
    },
  );
});
