import { screen } from '@testing-library/react-native';

import type { StarLook } from '@/core/constellation';
import type { StoredWord } from '@/data/word-repository';
import { renderThemed } from '@/ui/render-themed';

import { SessionResults } from './session-results';
import type { SessionSummary } from './session-summary';

const word = (id: string): StoredWord => ({
  id,
  term: id,
  translations: ['x'],
  hint: null,
  example: null,
  exampleTranslation: null,
  audio: null,
  exampleAudio: null,
  soundsLike: [],
  packId: 'en:es',
  chapterId: 'c',
});

const NEW: StarLook = { state: 'new', due: false };
const LEARNING: StarLook = { state: 'learning', due: false };

const summary = (gains: { newWords: number; movedUp: number }, steps = 1): SessionSummary => ({
  ...gains,
  sky: {
    chapter: {
      id: 'c',
      title: 'Casa y comida 1',
      entries: [
        { word: word('a'), state: 'learning', due: false, toCheck: false },
        { word: word('b'), state: 'new', due: false, toCheck: false },
      ],
      stars: [
        { id: 'a', x: 0.3, y: 0.5, state: 'learning', due: false },
        { id: 'b', x: 0.6, y: 0.5, state: 'new', due: false },
      ],
      lines: [],
    },
    steps: Array.from({ length: steps }, () => ({ id: 'a', from: NEW, to: LEARNING, line: null })),
  },
});

describe('SessionResults', () => {
  it('shows the answers, the chapter\'s sky as it ends, its title and what the session gained', async () => {
    await renderThemed(<SessionResults correct={7} total={10} summary={summary({ newWords: 5, movedUp: 1 })} actions={null} />);
    expect(screen.getByRole('header', { name: 'Sesión completa' })).toBeOnTheScreen();
    expect(screen.getByLabelText('7 de 10 a la primera.')).toBeOnTheScreen();
    expect(screen.getByText('5 palabras nuevas')).toBeOnTheScreen();
    expect(screen.getByText('1 palabra subió de estado')).toBeOnTheScreen();
    expect(screen.getByText('Casa y comida 1')).toBeOnTheScreen();
    expect(
      screen.getByRole('image', { name: 'Constelación de Casa y comida 1: 1 de 2 estrellas encendida' }),
    ).toBeOnTheScreen();
  });

  it('says nothing about a gain of zero', async () => {
    await renderThemed(<SessionResults correct={3} total={3} summary={summary({ newWords: 0, movedUp: 0 }, 0)} actions={null} />);
    expect(screen.queryByText(/nueva|subi/)).toBeNull();
  });

  it('shows only the answers when the sky could not be read', async () => {
    await renderThemed(<SessionResults correct={2} total={4} summary={null} actions={null} />);
    expect(screen.getByLabelText('2 de 4 a la primera.')).toBeOnTheScreen();
    expect(screen.queryByRole('image')).toBeNull();
  });
});
