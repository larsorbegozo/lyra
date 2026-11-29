import { fireEvent, screen } from '@testing-library/react-native';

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
    exampleSlowAudio={null}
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

  it('plays the example at normal speed from the speaker and slowly from the turtle', async () => {
    const normal = jest.fn();
    const slow = jest.fn();
    await renderThemed(
      <GameCard
        term="start"
        translation="empezar"
        otherTranslations={[]}
        hint={null}
        example="Do you want to start?"
        exampleTranslation={null}
        termAudio={null}
        exampleAudio={{ onPlay: normal, playing: false }}
        exampleSlowAudio={{ onPlay: slow, playing: false }}
        accent="primary"
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Escuchar la frase despacio' }));
    expect(slow).toHaveBeenCalledTimes(1);
    expect(normal).not.toHaveBeenCalled();
  });
});
