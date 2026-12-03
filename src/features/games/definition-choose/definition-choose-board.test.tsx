import { fireEvent, screen } from '@testing-library/react-native';

import { renderThemed } from '@/ui/render-themed';

import { testWord } from '../test-words';
import { DefinitionChooseBoard } from './definition-choose-board';
import { planDefinitionRound } from './round';

// The board's recordings need an audio module, which Jest has not.
jest.mock('expo-audio', () => ({
  useAudioPlayer: jest.fn(() => ({ play: jest.fn(), pause: jest.fn(), replace: jest.fn(), seekTo: jest.fn() })),
  useAudioPlayerStatus: jest.fn(() => ({ playing: false, isLoaded: false })),
}));

const word = { ...testWord('year', 'year', ['año']), definition: 'Doce meses seguidos' };
const others = ['week', 'hour', 'night'].map((term) => testWord(term));

describe('Elige la palabra', () => {
  it('asks by the definition, without the translation, and reports the first tap', async () => {
    const onAnswer = jest.fn();
    await renderThemed(
      <DefinitionChooseBoard
        round={planDefinitionRound(word, others)}
        onAnswer={onAnswer}
        onComplete={jest.fn()}
        onCannotListen={jest.fn()}
        autoplayAudio
      />,
    );
    expect(screen.getByText('Doce meses seguidos')).toBeTruthy();
    expect(screen.queryByText('año')).toBeNull();
    expect(screen.getAllByRole('button')).toHaveLength(4);

    await fireEvent.press(screen.getByRole('button', { name: 'week' }));
    expect(onAnswer).toHaveBeenCalledWith(expect.objectContaining({ wordId: 'year', correct: false, hintsUsed: 0 }));
  });
});
