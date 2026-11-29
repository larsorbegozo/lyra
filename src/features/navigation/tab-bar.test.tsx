import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { TabBar } from './tab-bar';

jest.mock('@/ui/feedback', () => ({ giveSelectionTick: jest.fn() }));

describe('TabBar', () => {
  it('names each tab with its place, and says which are not built yet', async () => {
    await renderThemed(<TabBar current="index" onPress={jest.fn()} bottomInset={0} />);
    expect(screen.getByRole('tab', { name: 'Inicio, pestaña 1 de 5' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Palabras, pestaña 2 de 5' })).not.toBeSelected();
    expect(screen.getByRole('tab', { name: 'Misiones, pronto, pestaña 3 de 5' })).toBeOnTheScreen();
  });

  it('opens a tab that is not built yet like any other', async () => {
    const onPress = jest.fn();
    await renderThemed(<TabBar current="index" onPress={onPress} bottomInset={0} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Ligas, pronto, pestaña 4 de 5' }));
    expect(onPress).toHaveBeenCalledWith('leagues');
  });
});
