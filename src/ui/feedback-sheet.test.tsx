import { fireEvent, screen } from '@testing-library/react-native';

import { FeedbackSheet } from './feedback-sheet';
import { renderThemed, schemes } from './render-themed';

describe('FeedbackSheet', () => {
  it.each(schemes)('states a correct answer plainly with the word and its translation (%s)', async (scheme) => {
    await renderThemed(
      <FeedbackSheet outcome="correct" term="jacket" translation="chaqueta" audio={null} onContinue={jest.fn()} />,
      scheme,
    );
    expect(screen.getByRole('header', { name: 'Correcto' })).toBeOnTheScreen();
    expect(screen.getByText('jacket: chaqueta', { exact: false })).toBeOnTheScreen();
  });

  it('gives the correct answer after a wrong one', async () => {
    await renderThemed(
      <FeedbackSheet outcome="wrong" term="jacket" translation="chaqueta" audio={null} onContinue={jest.fn()} />,
    );
    expect(screen.getByRole('header', { name: 'Incorrecto' })).toBeOnTheScreen();
    expect(screen.getByText('Era jacket: chaqueta.', { exact: false })).toBeOnTheScreen();
  });

  it('plays the recording and continues', async () => {
    const onPlay = jest.fn();
    const onContinue = jest.fn();
    await renderThemed(
      <FeedbackSheet outcome="correct" term="jacket" translation="chaqueta" audio={{ onPlay, playing: true }} onContinue={onContinue} />,
    );
    const listen = screen.getByRole('button', { name: 'Escuchar' });
    expect(listen).toBeSelected();
    fireEvent.press(listen);
    fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    expect(onPlay).toHaveBeenCalledTimes(1);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it('has no audio button when the pack has no recording', async () => {
    await renderThemed(
      <FeedbackSheet outcome="correct" term="jacket" translation="chaqueta" audio={null} onContinue={jest.fn()} />,
    );
    expect(screen.queryByRole('button', { name: 'Escuchar' })).toBeNull();
  });
});
