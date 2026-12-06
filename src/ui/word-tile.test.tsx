import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from './render-themed';
import { WordTile } from './word-tile';

describe('WordTile', () => {
  it('shows its text and reports a press', async () => {
    const onPress = jest.fn();
    await renderThemed(<WordTile text="doesn't" state="idle" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: "doesn't" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('says the result for a screen reader, not only in color', async () => {
    await renderThemed(<WordTile text="need" state="wrong" onPress={jest.fn()} />);
    expect(screen.getByRole('button', { name: 'need, incorrecta' })).toBeOnTheScreen();
  });

  it('uses the label it is given', async () => {
    await renderThemed(<WordTile text="need" state="idle" onPress={jest.fn()} accessibilityLabel="Añadir: need" />);
    expect(screen.getByRole('button', { name: 'Añadir: need' })).toBeOnTheScreen();
  });
});
