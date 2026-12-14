import { fireEvent, screen } from '@testing-library/react-native';

import type { StreakMoment } from '@/core/stats';
import { renderThemed } from '@/ui/render-themed';

import type { DayResult } from './day-result';
import { StreakScreen } from './streak-screen';

jest.mock('expo-router', () => ({ useIsFocused: () => true }));

// Monday 5 to Sunday 11 January 2026, studied Monday to Wednesday.
const day = (streak: StreakMoment): DayResult => ({
  streak,
  firstOfDay: true,
  week: ['05', '06', '07', '08', '09', '10', '11'].map((d, i) => ({
    date: `2026-01-${d}`,
    status: i < 3 ? 'counted' : i === 3 ? 'pending' : 'future',
    streak: i < 3 ? i + 1 : 0,
  })),
});
const show = (result: DayResult, onContinue = jest.fn()) =>
  renderThemed(<StreakScreen day={result} offer={null} onContinue={onContinue} />);

describe('StreakScreen', () => {
  it('says the streak and the week in one sentence, and continues', async () => {
    const onContinue = jest.fn();
    await show(day({ kind: 'ongoing', days: 3 }), onContinue);
    expect(screen.getByLabelText('Racha de 3 días. Esta semana: lunes, martes, miércoles.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    expect(onContinue).toHaveBeenCalled();
  });

  it('gives a milestone and a fresh start a line of their own', async () => {
    await show(day({ kind: 'milestone', days: 7 }));
    expect(screen.getByText('7 días seguidos. Esto ya es un hábito.', { includeHiddenElements: true })).toBeTruthy();
    await show(day({ kind: 'again', days: 1, best: 23 }));
    expect(screen.getByText('Día 1 otra vez. Tu mejor marca, 23 días, sigue ahí.', { includeHiddenElements: true })).toBeTruthy();
  });

  it('shows the count of the day before at first, and then today\'s', async () => {
    jest.useFakeTimers();
    await show(day({ kind: 'ongoing', days: 3 }));
    expect(screen.getByText('2', { includeHiddenElements: true })).toBeTruthy();
    await jest.advanceTimersByTimeAsync(800);
    expect(screen.getByText('3', { includeHiddenElements: true })).toBeTruthy();
    jest.useRealTimers();
  });
});
