import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { migrate } from '@/data/migrate';
import { loadPreferences } from '@/data/settings-repository';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { SettingsScreen } from './settings-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() }, Stack: { Screen: () => null } }));
jest.mock('expo-haptics', () => ({}));

async function open() {
  const db = createTestDatabase();
  await migrate(db);
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<SettingsScreen />);
  return db;
}

describe('SettingsScreen', () => {
  it('shows every switch on and saves the one turned off', async () => {
    const db = await open();
    const listening = await screen.findByRole('switch', { name: /Juegos de escucha/ });
    expect(screen.getAllByRole('switch', { checked: true })).toHaveLength(3);
    await fireEvent.press(listening);
    await waitFor(async () => expect((await loadPreferences(db)).listeningGames).toBe(false));
    expect(screen.getAllByRole('switch', { checked: true })).toHaveLength(2);
  });

  it('links to the credits', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Créditos' }));
    expect(router.push).toHaveBeenCalledWith('/credits');
  });
});
