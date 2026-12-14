import { fireEvent, screen } from '@testing-library/react-native';
import type { GestureResponderEvent } from 'react-native';

import type { Completed } from '@/core/quests';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import type { DayResult } from './day-result';
import { ResultsFlow } from './results-flow';
import type { StudyPhase } from './use-study-session';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { replace: jest.fn() },
  Stack: { Screen: () => null },
  useIsFocused: () => true,
}));

const day: DayResult = {
  streak: { kind: 'ongoing', days: 3 },
  firstOfDay: true,
  week: ['05', '06', '07', '08', '09', '10', '11'].map((d, i) => ({
    date: `2026-01-${d}`,
    status: i < 3 ? 'counted' : i === 3 ? 'pending' : 'future',
    streak: i < 3 ? i + 1 : 0,
  })),
};
const completed: Completed = {
  quests: [{ id: 'q0', metric: 'sessions', period: 'daily', from: 0, progress: 1, target: 1, completedOn: '2026-01-08' }],
  achievements: [],
};
const phase: Extract<StudyPhase, { kind: 'results' }> = {
  kind: 'results',
  answers: { total: 5, correct: 5 },
  summary: null,
  day,
  practiceOnly: false,
  completed,
};

/** A finger that came down at `timestamp` (the phone's clock, in ms), however late the app gets to handle it. */
const touch = (timestamp: number) => ({ nativeEvent: { timestamp } }) as unknown as GestureResponderEvent;

async function show(onClose = jest.fn()) {
  const db = createTestDatabase();
  await migrate(db);
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<ResultsFlow phase={phase} title="Sesión completa" moreLabel="Otra sesión" onClose={onClose} onMore={jest.fn()} />);
  return onClose;
}

describe('ResultsFlow', () => {
  it('shows the streak, then the missions, then the summary, one tap each', async () => {
    const onClose = await show();
    expect(screen.getByRole('button', { name: 'Seguir' })).toBeOnTheScreen();
    expect(screen.queryByText('Misiones y logros')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }), touch(10_000));
    expect(await screen.findByRole('header', { name: 'Misiones y logros' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }), touch(11_000));
    expect(await screen.findByRole('button', { name: 'Listo' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }), touch(12_000));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not let a second tap, meant for a slow first one, skip the missions screen', async () => {
    await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }), touch(10_000));
    await screen.findByRole('header', { name: 'Misiones y logros' });
    // The second finger came down 250 ms after the first; the missions screen only appeared afterwards.
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }), touch(10_250));
    expect(screen.getByRole('header', { name: 'Misiones y logros' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Listo' })).toBeNull();
  });

  it('does not let a tap meant for the missions screen close the summary', async () => {
    const onClose = await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }), touch(10_000));
    await fireEvent.press(await screen.findByRole('button', { name: 'Seguir' }), touch(11_000));
    await screen.findByRole('button', { name: 'Listo' });
    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }), touch(11_300));
    expect(onClose).not.toHaveBeenCalled();
  });
});
