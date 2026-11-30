import { fireEvent, screen } from '@testing-library/react-native';
import { Animated } from 'react-native';

import { renderThemed } from '@/ui/render-themed';

import { TabBar } from './tab-bar';

describe('TabBar', () => {
  it('names each tab with its place, and says which are not built yet', async () => {
    await renderThemed(<TabBar current="index" position={new Animated.Value(2)} onPress={jest.fn()} bottomInset={0} />);
    expect(screen.getByRole('tab', { name: 'Inicio, pestaña 3 de 5' })).toBeSelected();
    expect(screen.getByRole('tab', { name: 'Palabras, pestaña 1 de 5' })).not.toBeSelected();
    expect(screen.getByRole('tab', { name: 'Misiones, pestaña 2 de 5' })).toBeOnTheScreen();
  });

  it('opens a tab that is not built yet like any other', async () => {
    const onPress = jest.fn();
    await renderThemed(<TabBar current="index" position={new Animated.Value(2)} onPress={onPress} bottomInset={0} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Ligas, pronto, pestaña 4 de 5' }));
    expect(onPress).toHaveBeenCalledWith('leagues');
  });

  it('marks the tabs by where the pager is, before a screen is chosen', async () => {
    // Halfway between Misiones and Inicio, with Inicio still the one in view.
    await renderThemed(<TabBar current="index" position={new Animated.Value(1.5)} onPress={jest.fn()} bottomInset={0} />);
    const lit = (route: string) => screen.getByTestId(`tab-lit-${route}`, { includeHiddenElements: true });
    expect(lit('quests')).toHaveStyle({ opacity: 0.5 });
    expect(lit('index')).toHaveStyle({ opacity: 0.5 });
    expect(lit('words')).toHaveStyle({ opacity: 0 });
  });
});
