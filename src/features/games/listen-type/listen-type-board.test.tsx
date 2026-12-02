import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { RevealBottomContext } from '../sheet-dock';
import { testWord } from '../test-words';
import { ListenTypeBoard } from './listen-type-board';
import { planDictationRound } from './round';

const mockPlay = jest.fn();
jest.mock('expo-audio', () => ({
  useAudioPlayer: () => mockPlayer,
  useAudioPlayerStatus: () => ({ playing: false }),
}));
// One player for the board's life, as the real hook gives.
const mockPlayer = { replace: jest.fn(), play: () => mockPlay() };
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('@/data/audio-source', () => ({ audioSource: (_pack: string, path: string | null) => (path === null ? null : 1) }));

const jacket = { ...testWord('jacket', 'jacket', ['chaqueta']), audio: 'audio/jacket.word.m4a' };
const hear = { ...testWord('hear', 'hear', ['oír']), audio: 'audio/hear.word.m4a', soundsLike: ['here'] };

async function open(word = jacket) {
  const onAnswer = jest.fn();
  const onCannotListen = jest.fn();
  await renderThemed(
    <ListenTypeBoard
      round={planDictationRound(word)}
      onAnswer={onAnswer}
      onComplete={jest.fn()}
      onCannotListen={onCannotListen}
      autoplayAudio={false}
    />,
  );
  const answer = async (text: string) => {
    await fireEvent.changeText(screen.getByLabelText('Tu respuesta'), text);
    await fireEvent.press(screen.getByRole('button', { name: 'Comprobar' }));
  };
  return { onAnswer, onCannotListen, answer };
}

beforeEach(() => mockPlay.mockClear());

describe('ListenTypeBoard', () => {
  it('plays the word at once, whatever the new-word setting, and shows neither it nor its meaning', async () => {
    await open();
    expect(mockPlay).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('jacket')).toBeNull();
    expect(screen.queryByText('chaqueta')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Escuchar' })).toBeNull();
  });

  it('replays for free, and does not play again once answered', async () => {
    const { onAnswer, answer } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Escuchar la palabra otra vez' }));
    await answer('jacket');
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ correct: true, hintsUsed: 0 }));
    expect(mockPlay).toHaveBeenCalledTimes(2);
  });

  it('asks again, with no penalty, for a term that sounds the same, and shows the meaning', async () => {
    const { onAnswer, answer } = await open(hear);
    expect(screen.getByText('oír')).toBeOnTheScreen();
    await answer('here');
    expect(screen.getByText('Suena igual, pero buscamos otra palabra.')).toBeOnTheScreen();
    expect(onAnswer).not.toHaveBeenCalled();
    await answer('hear');
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ correct: true, hintsUsed: 0 }));
  });

  it('asks the screen to show what it says about a try, which large text leaves under the keyboard', async () => {
    const reveal = jest.fn();
    await renderThemed(
      <RevealBottomContext value={reveal}>
        <ListenTypeBoard
          round={planDictationRound(hear)}
          onAnswer={jest.fn()}
          onComplete={jest.fn()}
          onCannotListen={jest.fn()}
          autoplayAudio={false}
        />
      </RevealBottomContext>,
    );
    await fireEvent.changeText(screen.getByLabelText('Tu respuesta'), 'here');
    await fireEvent.press(screen.getByRole('button', { name: 'Comprobar' }));
    await fireEvent(screen.getByText('Suena igual, pero buscamos otra palabra.'), 'layout');
    expect(reveal).toHaveBeenCalledTimes(1);
  });

  it('lets the learner say they cannot listen, answering nothing', async () => {
    const { onAnswer, onCannotListen } = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Ahora no puedo escuchar' }));
    expect(onCannotListen).toHaveBeenCalledTimes(1);
    expect(onAnswer).not.toHaveBeenCalled();
  });
});
