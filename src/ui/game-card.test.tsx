import { screen } from '@testing-library/react-native';

import { GameCard } from './game-card';
import { renderThemed } from './render-themed';

const card = (otherTranslations: readonly string[]) => (
  <GameCard
    term="start"
    translation="empezar"
    otherTranslations={otherTranslations}
    hint={null}
    example={null}
    exampleTranslation={null}
    termAudio={null}
    exampleAudio={null}
    accent="primary"
  />
);

describe('GameCard', () => {
  it('shows the main translation and the others under it', async () => {
    await renderThemed(card(['comenzar', 'iniciar']));
    expect(screen.getByText('empezar')).toBeOnTheScreen();
    expect(screen.getByText('También: comenzar, iniciar')).toBeOnTheScreen();
  });

  it('says nothing about others when there are none', async () => {
    await renderThemed(card([]));
    expect(screen.queryByText(/También/)).toBeNull();
  });
});
