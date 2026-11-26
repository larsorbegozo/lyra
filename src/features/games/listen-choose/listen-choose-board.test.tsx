import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { testWord } from '../test-words';
import { ListenChooseBoard } from './listen-choose-board';
import { planListeningRound } from './round';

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

async function open() {
  mockPlay.mockClear();
  const onAnswer = jest.fn();
  await renderThemed(
    <ListenChooseBoard
      round={planListeningRound(word, others, [word, ...others], () => 0.3)}
      onAnswer={onAnswer}
      onComplete={jest.fn()}
    />,
  );
  return { onAnswer };
}

describe('ListenChooseBoard', () => {
  it('plays the word once without showing it, and again on each tap of the button', async () => {
    await open();
    expect(mockPlay).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('jacket')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Escuchar' }));
    expect(mockPlay).toHaveBeenCalledTimes(2);
  });

  it('rates the tapped translation and then shows the word', async () => {
    const { onAnswer } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'chaqueta' }));
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'jacket', correct: true, hintsUsed: 0 }));
    expect(screen.getByText('jacket', { exact: false })).toBeOnTheScreen();
    expect(mockPlay).toHaveBeenCalledTimes(1);
  });
});
