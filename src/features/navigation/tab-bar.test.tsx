import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { TabBar } from './tab-bar';

describe('TabBar', () => {
  it('names each tab with its place, and says which are not built yet', async () => {
    await renderThemed(<TabBar current="index" onPress={jest.fn()} bottomInset={0} />);
    expect(screen.getByRole('tab', { name: 'Inicio, pestaña 3 de 5' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Palabras, pestaña 1 de 5' })).not.toBeSelected();
    expect(screen.getByRole('tab', { name: 'Misiones, pestaña 2 de 5' })).toBeOnTheScreen();
  });

  it('opens a tab that is not built yet like any other', async () => {
    const onPress = jest.fn();
    await renderThemed(<TabBar current="index" onPress={onPress} bottomInset={0} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Ligas, pronto, pestaña 4 de 5' }));
    expect(onPress).toHaveBeenCalledWith('leagues');
  });

  it('stays the same bar going to and from the night screen, so it does not blink', async () => {
    const { rerender } = await renderThemed(<TabBar current="index" onPress={jest.fn()} bottomInset={0} />);
    const words = () => screen.getByRole('tab', { name: /^Palabras/ });
    const before = words();
    await rerender(<TabBar current="quests" onPress={jest.fn()} bottomInset={0} />);
    expect(words()).toBe(before);
  });
});
