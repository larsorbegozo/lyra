import { fireEvent, screen } from '@testing-library/react-native';

import type { StoredWord } from '@/data/word-repository';
import { renderThemed } from '@/ui/render-themed';

import { testWord } from '../test-words';
import { CompleteSentenceBoard } from './complete-sentence-board';
import { planCompleteRound } from './round';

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

const word: StoredWord = {
  ...testWord('more', 'more', ['más']),
  example: 'I need more sleep.',
  exampleTranslation: 'Necesito dormir más.',
};
const others = ['less', 'cold', 'late'].map((term) => testWord(term, term, [`t-${term}`]));

async function open() {
  const onAnswer = jest.fn();
  const onComplete = jest.fn();
  await renderThemed(
    <CompleteSentenceBoard
      round={planCompleteRound(word, others, () => 0.3)}
      onAnswer={onAnswer}
      onComplete={onComplete}
      onCannotListen={jest.fn()}
      autoplayAudio
    />,
  );
  return { onAnswer, onComplete };
}

describe('CompleteSentenceBoard', () => {
  it('shows the sentence with a blank, its translation and four terms', async () => {
    await open();
    expect(screen.getByText('Completa la frase.')).toBeOnTheScreen();
    expect(screen.getByLabelText('I need espacio en blanco sleep.')).toBeOnTheScreen();
    expect(screen.getByText('Necesito dormir más.')).toBeOnTheScreen();
    for (const term of ['more', 'less', 'cold', 'late']) {
      expect(screen.getByRole('button', { name: term })).toBeOnTheScreen();
    }
    expect(screen.queryByRole('button', { name: 'Escuchar el ejemplo' })).toBeNull();
  });

  it('reports a right answer once, fills in the blank and ends the round on Continuar', async () => {
    const { onAnswer, onComplete } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'more' }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'more', correct: true, hintsUsed: 0 }));
    expect(screen.queryByLabelText(/espacio en blanco/)).toBeNull();
    expect(screen.getByRole('header', { name: '¡Muy bien!' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('reports a wrong answer, reveals the right term and ignores further taps', async () => {
    const { onAnswer } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'less' }));
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'more', correct: false }));
    expect(screen.getByRole('button', { name: 'less, incorrecta' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'more, correcta' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Casi…' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'more, correcta' }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });
});
