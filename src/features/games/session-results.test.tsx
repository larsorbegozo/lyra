import { fireEvent, screen } from '@testing-library/react-native';

import type { StarLook } from '@/core/constellation';
import type { StoredWord } from '@/data/word-repository';
import { renderThemed } from '@/ui/render-themed';

import { SessionResults } from './session-results';
import type { DayResult } from './day-result';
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
  exampleSlowAudio: null,
  soundsLike: [], partOfSpeech: null, citationForm: null,
  packId: 'en:es',
  chapterId: 'c',
});

const NEW: StarLook = { state: 'new', due: false };
const LEARNING: StarLook = { state: 'learning', due: false };

const summary = (gains: { newWords: number; movedUp: number }, steps = 1, keysEarned = 0): SessionSummary => ({
  ...gains,
  keysEarned,
  firstKey: false,
  sky: {
    part: {
      id: 'p',
      groupId: 'g',
      groupTitle: 'Casa', groupColor: null, groupIcon: null, toKey: null,
      number: 2,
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
    steps: Array.from({ length: steps }, () => ({ id: 'a', from: NEW, to: LEARNING, lines: [] })),
  },
});

const render = (props: Partial<Parameters<typeof SessionResults>[0]> & { summary: SessionSummary | null }) =>
  renderThemed(<SessionResults title="Sesión completa" note={null} day={null} returning={null} actions={null} {...props} />);

describe('SessionResults', () => {
  it('leads with what was gained, then shows the part\'s sky as it ends', async () => {
    await render({ summary: summary({ newWords: 5, movedUp: 1 }) });
    expect(screen.getByRole('header', { name: 'Ganaste hoy' })).toBeOnTheScreen();
    expect(screen.getByLabelText('5 palabras nuevas')).toBeOnTheScreen();
    expect(screen.getByLabelText('1 subió de estado')).toBeOnTheScreen();
    expect(screen.getByText('Casa', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('Parte 2', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'Casa, parte 2: 1 de 2 estrellas encendida' })).toBeOnTheScreen();
  });

  it('says nothing about a gain of zero, and titles the page by the session instead', async () => {
    await render({ summary: summary({ newWords: 0, movedUp: 0 }, 0) });
    expect(screen.getByRole('header', { name: 'Sesión completa' })).toBeOnTheScreen();
    expect(screen.queryByText(/nueva|subi/)).toBeNull();
    await render({ summary: summary({ newWords: 3, movedUp: 0 }) });
    expect(screen.queryByLabelText(/subi/)).toBeNull();
  });

  it('offers to spend a key the session earned, and nothing when it earned none', async () => {
    const onSpendKey = jest.fn();
    await render({ summary: summary({ newWords: 0, movedUp: 1 }, 1, 1), onSpendKey });
    expect(screen.getByText('Has ganado una llave')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Elegir qué abrir' }));
    expect(onSpendKey).toHaveBeenCalled();
    await render({ summary: summary({ newWords: 0, movedUp: 1 }, 1, 0), onSpendKey });
    expect(screen.queryByText(/llave/)).toBeNull();
  });

  it('shows no sky when it could not be read', async () => {
    await render({ summary: null });
    expect(screen.queryByRole('image')).toBeNull();
  });

  it('says that the day\'s goal was reached, only when this session reached it', async () => {
    const day = (goalReached: boolean): DayResult => ({
      streak: { kind: 'ongoing', days: 2 },
      firstOfDay: false,
      goalReached,
      week: [],
    });
    await render({ summary: null, day: day(true) });
    expect(screen.getByText('Meta de hoy cumplida')).toBeOnTheScreen();
    await render({ summary: null, day: day(false) });
    expect(screen.queryByText('Meta de hoy cumplida')).toBeNull();
  });

  it('shows the title it is given and its note', async () => {
    await render({ title: 'Repaso completo', note: 'Una nota.', summary: null });
    expect(screen.getByRole('header', { name: 'Repaso completo' })).toBeOnTheScreen();
    expect(screen.getByText('Una nota.')).toBeOnTheScreen();
  });

  it('says how near the part is to its key and when reviews come back, when it knows', async () => {
    const withKey = summary({ newWords: 6, movedUp: 0 });
    withKey.sky!.part.toKey = { done: 8, needed: 20 };
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const date = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
    await render({ summary: withKey, returning: { date, count: 6 } });
    expect(screen.getByText('Faltan 12 palabras para la llave')).toBeOnTheScreen();
    expect(screen.getByRole('progressbar', { name: 'Hacia la llave: 8 de 20' })).toBeOnTheScreen();
    expect(screen.getByText('Mañana vuelven 6 repasos')).toBeOnTheScreen();
    await render({ summary: summary({ newWords: 6, movedUp: 0 }) });
    expect(screen.queryByText(/Faltan|vuelven/)).toBeNull();
  });
});
