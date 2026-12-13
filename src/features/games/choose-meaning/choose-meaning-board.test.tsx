import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { testWord } from '../test-words';
import { ChooseMeaningBoard } from './choose-meaning-board';
import { planMeaningRound } from './round';

const mockPlay = jest.fn();
jest.mock('expo-audio', () => ({
  useAudioPlayer: () => mockPlayer,
  useAudioPlayerStatus: () => ({ playing: false }),
}));
const mockPlayer = { replace: jest.fn(), play: () => mockPlay() };
jest.mock('@/data/audio-source', () => ({ audioSource: (_pack: string, path: string | null) => (path ? 1 : null) }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));

const word = { ...testWord('jacket', 'jacket', ['chaqueta']), audio: 'audio/jacket.word.m4a' };
const others = ['abrigo', 'camisa', 'zapato'].map((text) => testWord(text, text, [text]));

async function open({ playsWordOnStart = false, autoplayAudio = true } = {}) {
  mockPlay.mockClear();
  const onAnswer = jest.fn();
  const onComplete = jest.fn();
  await renderThemed(
    <ChooseMeaningBoard
      round={{ ...planMeaningRound(word, others, () => 0.3), playsWordOnStart }}
      onAnswer={onAnswer}
      onComplete={onComplete}
      onCannotListen={jest.fn()}
      autoplayAudio={autoplayAudio}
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
    expect(screen.queryByText('Continuar')).toBeNull();
  });

  it('reports a right answer once, shows the feedback sheet and ends the round on Continuar', async () => {
    const { onAnswer, onComplete } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'chaqueta' }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'jacket', correct: true, hintsUsed: 0 }));
    expect(screen.getByRole('header', { name: '¡Muy bien!' })).toBeOnTheScreen();
    expect(onComplete).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('reports a wrong answer, marks the tapped tile, reveals the right one and ignores further taps', async () => {
    const { onAnswer } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'abrigo' }));
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'jacket', correct: false }));
    expect(screen.getByRole('button', { name: 'abrigo, incorrecta' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'chaqueta, correcta' })).toBeOnTheScreen();
    expect(screen.getByRole('header', { name: 'Casi…' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'chaqueta, correcta' }));
    expect(onAnswer).toHaveBeenCalledTimes(1);
  });

  it('plays the word by itself only when the round asks for it and the learner allows it', async () => {
    await open();
    expect(mockPlay).not.toHaveBeenCalled();
    await open({ playsWordOnStart: true });
    expect(mockPlay).toHaveBeenCalledTimes(1);
    await open({ playsWordOnStart: true, autoplayAudio: false });
    expect(mockPlay).not.toHaveBeenCalled();
  });
});
