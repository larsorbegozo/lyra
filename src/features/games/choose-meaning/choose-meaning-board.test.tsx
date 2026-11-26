import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { testWord } from '../test-words';
import { ChooseMeaningBoard } from './choose-meaning-board';
import { planMeaningRound } from './round';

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

const word = testWord('jacket', 'jacket', ['chaqueta']);
const others = ['abrigo', 'camisa', 'zapato'].map((text) => testWord(text, text, [text]));

async function open() {
  const onAnswer = jest.fn();
  const onComplete = jest.fn();
  await renderThemed(
    <ChooseMeaningBoard
      round={planMeaningRound(word, others, () => 0.3)}
      onAnswer={onAnswer}
      onComplete={onComplete}
      onCannotListen={jest.fn()}
    />,
  );
  return { onAnswer, onComplete };
}

describe('ChooseMeaningBoard', () => {
  it('asks about the word and offers four translations', async () => {
    await open();
    expect(screen.getByText('¿Qué significa?')).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'jacket' })).toBeOnTheScreen();
    for (const text of ['chaqueta', 'abrigo', 'camisa', 'zapato']) {
      expect(screen.getByRole('button', { name: text })).toBeOnTheScreen();
    }
    expect(screen.queryByText('Seguir')).toBeNull();
  });

  it('reports a right answer once, shows the feedback sheet and ends the round on Seguir', async () => {
    const { onAnswer, onComplete } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'chaqueta' }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'jacket', correct: true, hintsUsed: 0 }));
    expect(screen.getByRole('header', { name: 'Correcto' })).toBeOnTheScreen();
    expect(onComplete).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('reports a wrong answer, marks the tapped tile, reveals the right one and ignores further taps', async () => {
    const { onAnswer } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'abrigo' }));
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'jacket', correct: false }));
    expect(screen.getByRole('button', { name: 'abrigo, incorrecta' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'chaqueta, correcta' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Incorrecto' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'chaqueta, correcta' }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });
});
