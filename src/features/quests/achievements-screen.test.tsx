import { screen } from '@testing-library/react-native';

import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { AchievementsScreen } from './achievements-screen';
import { installedDatabase, study } from './test-quests';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { back: jest.fn() },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

async function show(db: SqlDatabase) {
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<AchievementsScreen />);
}

describe('AchievementsScreen', () => {
  it('lists the whole catalog as still to get to a new learner', async () => {
    await show(await installedDatabase());
    expect(await screen.findByText('0 de 9 conseguidos')).toBeOnTheScreen();
    expect(screen.getByText('Por conseguir')).toBeOnTheScreen();
    expect(screen.queryByText('Conseguidos')).toBeNull();
    expect(screen.getAllByLabelText(/, \d+ de \d+$/)).toHaveLength(9);
  });

  it('shows what a finished session earned, with its day', async () => {
    const db = await installedDatabase();
    await study(db);
    await show(db);
    expect(await screen.findByLabelText(/^Primera sesión, conseguido el /)).toBeOnTheScreen();
    expect(screen.getByText('1 de 9 conseguido')).toBeOnTheScreen();
    expect(screen.getByText('Conseguidos')).toBeOnTheScreen();
  });
});
