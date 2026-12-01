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
      groupTitle: 'Casa', groupColor: null, groupIcon: null,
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

describe('SessionResults', () => {
  it("shows the answers, the part's sky as it ends, its title and what the session gained", async () => {
    await renderThemed(
      <SessionResults
        title="Sesión completa"
        note={null}
        correct={7}
        total={10}
        summary={summary({ newWords: 5, movedUp: 1 })}
        day={null}
        actions={null}
      />,
    );
    expect(screen.getByRole('header', { name: 'Sesión completa' })).toBeOnTheScreen();
    expect(screen.getByLabelText('7 de 10 a la primera.')).toBeOnTheScreen();
    expect(screen.getByText('5 palabras nuevas')).toBeOnTheScreen();
    expect(screen.getByText('1 palabra subió de estado')).toBeOnTheScreen();
    expect(screen.getByText('Casa', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByText('Parte 2', { includeHiddenElements: true })).toBeOnTheScreen();
    expect(screen.getByRole('image', { name: 'Casa, parte 2: 1 de 2 estrellas encendida' })).toBeOnTheScreen();
  });

  it('offers to spend a key the session earned, and nothing when it earned none', async () => {
    const onSpendKey = jest.fn();
    const results = (keys: number) => (
      <SessionResults
        title="Sesión completa"
        note={null}
        correct={3}
        total={3}
        summary={summary({ newWords: 0, movedUp: 1 }, 1, keys)}
        day={null}
        onSpendKey={onSpendKey}
        actions={null}
      />
    );
    await renderThemed(results(1));
    expect(screen.getByText('Has ganado una llave')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Elegir qué abrir' }));
    expect(onSpendKey).toHaveBeenCalled();
    await renderThemed(results(0));
    expect(screen.queryByText(/llave/)).toBeNull();
  });

  it('says nothing about a gain of zero', async () => {
    await renderThemed(
      <SessionResults
        title="Sesión completa"
        note={null}
        correct={3}
        total={3}
        summary={summary({ newWords: 0, movedUp: 0 }, 0)}
        day={null}
        actions={null}
      />,
    );
    expect(screen.queryByText(/nueva|subi/)).toBeNull();
  });

  it('shows only the answers when the sky could not be read', async () => {
    await renderThemed(<SessionResults title="Sesión completa" note={null} correct={2} total={4} summary={null} day={null} actions={null} />);
    expect(screen.getByLabelText('2 de 4 a la primera.')).toBeOnTheScreen();
    expect(screen.queryByRole('image')).toBeNull();
  });

  const day = (streak: DayResult['streak'], goalReached = false): DayResult => ({
    streak,
    goalReached,
    // Monday 5 to Sunday 11 January 2026, studied Monday and Tuesday.
    week: ['05', '06', '07', '08', '09', '10', '11'].map((d, i) => ({
      date: `2026-01-${d}`,
      status: i < 2 ? 'counted' : 'future',
    })),
  });
  const show = (result: DayResult) =>
    renderThemed(<SessionResults title="Sesión completa" note={null} correct={1} total={1} summary={null} day={result} actions={null} />);

  it('says the streak and the week in one sentence, and that the goal was met', async () => {
    await show(day({ kind: 'ongoing', days: 2 }, true));
    expect(screen.getByLabelText('Racha de 2 días. Esta semana: lunes, martes.')).toBeOnTheScreen();
    expect(screen.getByText('Meta de hoy cumplida')).toBeOnTheScreen();
  });

  it('gives a milestone and a fresh start a line of their own', async () => {
    await show(day({ kind: 'milestone', days: 7 }));
    expect(screen.getByText('7 días seguidos. Esto ya es un hábito.', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText('Meta de hoy cumplida')).toBeNull();
  });

  it('keeps the best streak in sight after a loss', async () => {
    await show(day({ kind: 'again', days: 1, best: 23 }));
    expect(
      screen.getByText('Día 1 otra vez. Tu mejor marca, 23 días, sigue ahí.', { includeHiddenElements: true }),
    ).toBeTruthy();
  });
  it('shows the title it is given and its note under the score', async () => {
    await renderThemed(
      <SessionResults title="Repaso completo" note="Una nota." correct={2} total={2} summary={null} day={null} actions={null} />,
    );
    expect(screen.getByRole('header', { name: 'Repaso completo' })).toBeOnTheScreen();
    expect(screen.getByText('Una nota.')).toBeOnTheScreen();
  });

  it('names the one quest completed and counts several achievements', async () => {
    const done = { progress: 1, target: 1, completedOn: '2026-01-06' };
    await renderThemed(
      <SessionResults
        title="Sesión completa"
        note={null}
        correct={1}
        total={1}
        summary={null}
        day={null}
        completed={{
          quests: [{ id: 'q', metric: 'sessions', ...done }],
          achievements: [
            { id: 'a', metric: 'sessions', ...done },
            { id: 'b', metric: 'partsFinished', ...done },
          ],
        }}
        actions={null}
      />,
    );
    expect(screen.getByText('Misión cumplida: Termina 1 sesión')).toBeOnTheScreen();
    expect(screen.getByText('2 logros nuevos')).toBeOnTheScreen();
  });
});
