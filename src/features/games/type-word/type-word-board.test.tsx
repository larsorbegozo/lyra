import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { testWord } from '../test-words';
import { planTypingRound } from './round';
import { TypeWordBoard } from './type-word-board';

jest.mock('expo-audio', () => ({
  useAudioPlayer: () => ({ replace: jest.fn(), play: jest.fn() }),
  useAudioPlayerStatus: () => ({ playing: false }),
}));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));

const word = { ...testWord('jacket', 'jacket', ['chaqueta']), example: 'Take your jacket.' };

async function open() {
  const onAnswer = jest.fn();
  const onComplete = jest.fn();
  await renderThemed(
    <TypeWordBoard
      round={planTypingRound(word, [word])}
      onAnswer={onAnswer}
      onComplete={onComplete}
      onCannotListen={jest.fn()}
      autoplayAudio
    />,
  );
  const answer = async (text: string) => {
    await fireEvent.changeText(screen.getByLabelText('Tu respuesta'), text);
    await fireEvent.press(screen.getByRole('button', { name: 'Comprobar' }));
  };
  return { onAnswer, onComplete, answer };
}

describe('TypeWordBoard', () => {
  it('asks with the meaning and does not show the word', async () => {
    await open();
    expect(screen.getByRole('header', { name: 'chaqueta' })).toBeOnTheScreen();
    expect(screen.queryByText('jacket')).toBeNull();
  });

  it('gives another try after a typo, then reports a right answer with a hint', async () => {
    const { onAnswer, onComplete, answer } = await open();
    await answer('jaket');
    expect(screen.getByText('Casi. Revisa cómo se escribe e inténtalo otra vez.')).toBeOnTheScreen();
    expect(onAnswer).not.toHaveBeenCalled();
    await answer('jacket');
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'jacket', correct: true, hintsUsed: 1 }));
    expect(screen.getByRole('header', { name: 'Correcto' })).toBeOnTheScreen();
    expect(screen.getByText('Escribiste: jaket')).toBeOnTheScreen();
    expect(screen.getByText('Take your jacket.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('counts "No lo sé" as wrong and shows the word', async () => {
    const { onAnswer } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'No lo sé' }));
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ correct: false, hintsUsed: 0 }));
    expect(screen.getByRole('header', { name: 'Incorrecto' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Tu respuesta')).toBeNull();
  });
});
