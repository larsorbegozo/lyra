import { fireEvent, screen } from '@testing-library/react-native';

import type { WeekDay } from '@/core/stats';
import { renderThemed } from '@/ui/render-themed';

import { RunResults } from './run-results';
import type { RunResults as Results } from './use-timed-run';

jest.mock('@/ui/pixel-digits', () => ({ PixelDigits: () => null }));

// Monday 5 to Sunday 11 January 2026, studied Monday and Tuesday.
const week: WeekDay[] = ['05', '06', '07', '08', '09', '10', '11'].map((d, i) => ({
  date: `2026-01-${d}`,
  status: i < 2 ? 'counted' : 'future',
  streak: i < 2 ? i + 1 : 0,
}));
const finished: Results = {
  kind: 'results',
  score: 27,
  finished: true,
  previousRecord: 24,
  day: { streak: { kind: 'ongoing', days: 2 }, firstOfDay: true, week },
  completed: null,
};
const show = (results: Partial<Results>, onDone = jest.fn(), onAgain = jest.fn()) =>
  renderThemed(<RunResults results={{ ...finished, ...results }} onDone={onDone} onAgain={onAgain} />);

describe('RunResults', () => {
  afterEach(async () => {
    await screen.unmount();
  });

  it.each([
    [null, '¡Primer récord!'],
    [24, '¡Nuevo récord!'],
    [31, 'Tu récord · 31'],
  ])('with a record of %s before it, says %s', async (previousRecord, badge) => {
    await show({ previousRecord });
    expect(screen.getByText(badge)).toBeOnTheScreen();
  });

  it('claims no record when the old one could not be read', async () => {
    await show({ previousRecord: undefined });
    expect(screen.queryByText(/récord/i)).toBeNull();
  });

  it('says the score whole while its digits count up, and the week in one sentence', async () => {
    await show({});
    expect(screen.getByLabelText('27 palabras')).toBeOnTheScreen();
    expect(screen.getByLabelText('Racha de 2 días. Esta semana: lunes, martes.')).toBeOnTheScreen();
  });

  it('shows a run ended early with no record and no streak', async () => {
    await show({ finished: false, previousRecord: undefined, day: null });
    expect(screen.getByText('Partida sin terminar')).toBeOnTheScreen();
    expect(screen.getByText('Esta partida no cuenta para el récord ni para la racha.')).toBeOnTheScreen();
    expect(screen.queryByLabelText(/Racha de/)).toBeNull();
  });

  it('names the quest and the achievement the run completed', async () => {
    const completed = {
      quests: [{ metric: 'sessions', target: 1 }],
      achievements: [{ metric: 'rightAnswers', target: 1000 }],
    } as unknown as NonNullable<Results['completed']>;
    await show({ completed });
    expect(screen.getByLabelText(/^Misión cumplida: .+\. Logro desbloqueado: .+/)).toBeOnTheScreen();
  });

  it('leaves or plays again', async () => {
    const onDone = jest.fn();
    const onAgain = jest.fn();
    await show({}, onDone, onAgain);
    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Otra vez' }));
    expect(onDone).toHaveBeenCalled();
    expect(onAgain).toHaveBeenCalled();
  });
});
