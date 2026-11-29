import { screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { CommunityScreen, LeaguesScreen, QuestsScreen } from './soon-screen';

describe('"Pronto" screens', () => {
  it.each([
    ['Misiones', QuestsScreen],
    ['Ligas', LeaguesScreen],
    ['Comunidad', CommunityScreen],
  ])('%s says it is coming, with nothing to press', async (title, Screen) => {
    await renderThemed(<Screen />);
    expect(screen.getByRole('header', { name: title })).toBeOnTheScreen();
    expect(screen.getByText('Pronto')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
