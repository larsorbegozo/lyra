import { fireEvent, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { FeedbackSheet } from './feedback-sheet';
import { renderThemed, schemes } from './render-themed';

jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));

describe('FeedbackSheet', () => {
  beforeEach(() => jest.mocked(Haptics.impactAsync).mockClear());

  it.each([
    ['correct', 'light'],
    ['wrong', 'medium'],
  ] as const)('taps lightly for %s answers and firmer for wrong ones (%s)', async (outcome, style) => {
    await renderThemed(
      <FeedbackSheet outcome={outcome} term="jacket" translation="chaqueta" audio={null} onContinue={jest.fn()} />,
    );
    expect(Haptics.impactAsync).toHaveBeenCalledTimes(1);
    expect(Haptics.impactAsync).toHaveBeenCalledWith(style);
  });

  it.each(schemes)('states a correct answer plainly with the word and its translation (%s)', async (scheme) => {
    await renderThemed(
      <FeedbackSheet outcome="correct" term="jacket" translation="chaqueta" audio={null} onContinue={jest.fn()} />,
      scheme,
    );
    expect(screen.getByRole('header', { name: '¡Muy bien!' })).toBeOnTheScreen();
    expect(screen.getByText('«jacket» significa «chaqueta».', { exact: false })).toBeOnTheScreen();
  });

  it('gives the correct answer after a wrong one', async () => {
    await renderThemed(
      <FeedbackSheet outcome="wrong" term="jacket" translation="chaqueta" audio={null} onContinue={jest.fn()} />,
    );
    expect(screen.getByRole('header', { name: 'Casi…' })).toBeOnTheScreen();
    expect(screen.getByText('«jacket» significa «chaqueta».', { exact: false })).toBeOnTheScreen();
  });

  it('plays the recording and continues', async () => {
    const onPlay = jest.fn();
    const onContinue = jest.fn();
    await renderThemed(
      <FeedbackSheet outcome="correct" term="jacket" translation="chaqueta" audio={{ onPlay, playing: true }} onContinue={onContinue} />,
    );
    const listen = screen.getByRole('button', { name: 'Escuchar' });
    expect(listen).toBeSelected();
    await fireEvent.press(listen);
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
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
