import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { loadQuestsSeen } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { QuestsScreen } from './quests-screen';
import { installedDatabase, study } from './test-quests';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn() },
    useIsFocused: () => true,
    useScrollToTop: () => {},
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

async function show(db: SqlDatabase) {
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<QuestsScreen />);
}

describe('QuestsScreen', () => {
  it('shows today, this week and the closest achievements to a new learner', async () => {
    await show(await installedDatabase());
    expect(await screen.findByText('Hoy')).toBeOnTheScreen();
    expect(screen.getByText('Esta semana')).toBeOnTheScreen();
    expect(screen.getByText('Logros')).toBeOnTheScreen();
    expect(screen.getByText('Nuevas mañana')).toBeOnTheScreen();
    expect(screen.getByLabelText('Primera sesión, 0 de 1')).toBeOnTheScreen();
    expect(screen.getByText('Los que tienes más cerca')).toBeOnTheScreen();
    // The one control: the way to all the achievements.
    await fireEvent.press(screen.getByRole('button', { name: 'Ver todos' }));
    expect(router.push).toHaveBeenCalledWith('/achievements');
  });

  it('remembers what it showed, for the next visit to move from', async () => {
    const db = await installedDatabase();
    await study(db);
    await show(db);
    await screen.findByText('Hoy');
    // Three quests of the day and two of the week.
    await waitFor(async () => expect(Object.keys(await loadQuestsSeen(db))).toHaveLength(5));
  });

  it('opens with Lyra saying how today stands', async () => {
    await show(await installedDatabase());
    expect(await screen.findByText(/Tres misiones para hoy|cielo por llenar|Cuando quieras/)).toBeOnTheScreen();
  });

  it('lists the quest of the day first, then the medium one and the easy one', async () => {
    await show(await installedDatabase());
    await screen.findByText('Hoy');
    const daily = screen.getAllByLabelText(/(^Misión del día, difícil: |, (Media|Fácil)$)/);
    expect(daily.map((card) => String(card.props.accessibilityLabel))).toEqual([
      expect.stringMatching(/^Misión del día, difícil: /),
      expect.stringMatching(/, Media$/),
      expect.stringMatching(/, Fácil$/),
    ]);
    expect(screen.getByText('Misión del día · Difícil')).toBeOnTheScreen();
  });

  it('says so when the quests cannot be read', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    await show(createTestDatabase());
    expect(await screen.findByText(/No se pudieron cargar las misiones/)).toBeOnTheScreen();
    error.mockRestore();
  });
});
