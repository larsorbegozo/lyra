import { fireEvent, screen, waitFor } from '@testing-library/react-native';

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
  it('opens on the daily quests, with the week and the achievements a tab away', async () => {
    await show(await installedDatabase());
    expect(await screen.findByText('Progreso diario')).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Diarias' })).toBeSelected();
    expect(screen.getByText('Nuevas mañana')).toBeOnTheScreen();
    // The board's bar: on some days a quest's own count reads "0 / 3" too.
    expect(screen.getByLabelText('Progreso diario, 0 / 3')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Semanales' }));
    expect(screen.getByText('Progreso semanal')).toBeOnTheScreen();
    expect(screen.getByText('Nuevas el lunes')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('tab', { name: 'Logros' }));
    expect(screen.getByText('Mi colección')).toBeOnTheScreen();
    expect(screen.getByText(/desbloqueados/)).toHaveTextContent('0 de 19 desbloqueados');
    expect(screen.getByLabelText('Sesiones, sin medalla, 0 de 50 para la medalla de bronce')).toBeOnTheScreen();
  });

  it('remembers what it showed, for the next visit to move from', async () => {
    const db = await installedDatabase();
    await study(db);
    await show(db);
    await screen.findByText('Progreso diario');
    // Three quests of the day and two of the week.
    await waitFor(async () => expect(Object.keys(await loadQuestsSeen(db))).toHaveLength(5));
  });

  it('opens with Lyra saying how today stands', async () => {
    await show(await installedDatabase());
    expect(await screen.findByText(/Tres misiones para hoy|cielo por llenar|Cuando quieras/)).toBeOnTheScreen();
  });

  it('says so when the quests cannot be read', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    await show(createTestDatabase());
    expect(await screen.findByText(/No se pudieron cargar las misiones/)).toBeOnTheScreen();
    error.mockRestore();
  });
});
