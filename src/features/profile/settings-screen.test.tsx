import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { migrate } from '@/data/migrate';
import { loadDailyGoal, loadPreferences } from '@/data/settings-repository';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { SettingsScreen } from './settings-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { back: jest.fn(), push: jest.fn() },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});
jest.mock('expo-haptics', () => ({}));

async function show() {
  const db = createTestDatabase();
  await migrate(db);
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<SettingsScreen />);
  return db;
}

describe('SettingsScreen', () => {
  beforeEach(() => {
    jest.mocked(router.push).mockClear();
    jest.mocked(router.back).mockClear();
  });

  it('closes', async () => {
    await show();
    await fireEvent.press(await screen.findByRole('button', { name: 'Cerrar' }));
    expect(router.back).toHaveBeenCalled();
  });

  it('shows every switch on and saves the one turned off', async () => {
    const db = await show();
    const listening = await screen.findByRole('switch', { name: /Juegos de escucha/ });
    expect(screen.getAllByRole('switch', { checked: true })).toHaveLength(4);
    await fireEvent.press(listening);
    await waitFor(async () => expect((await loadPreferences(db)).listeningGames).toBe(false));
    expect(screen.getAllByRole('switch', { checked: true })).toHaveLength(3);
  });

  it('starts with a daily goal of 20 and saves the one chosen', async () => {
    const db = await show();
    expect(await screen.findByRole('radio', { name: '20 respuestas al día', checked: true })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: '50 respuestas al día' }));
    await waitFor(async () => expect(await loadDailyGoal(db)).toBe(50));
    expect(screen.getByRole('radio', { name: '50 respuestas al día', checked: true })).toBeOnTheScreen();
  });

  it('opens Créditos', async () => {
    await show();
    await fireEvent.press(await screen.findByRole('button', { name: 'Créditos' }));
    expect(router.push).toHaveBeenLastCalledWith('/credits');
  });
});
