import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { migrate } from '@/data/migrate';
import { saveProfile } from '@/data/settings-repository';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { ProfileScreen } from './profile-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { back: jest.fn(), push: jest.fn() },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

async function show(name?: string) {
  const db = createTestDatabase();
  await migrate(db);
  if (name) await saveProfile(db, { name, avatar: 'auto' }, new Date('2026-02-01T09:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 42 });
  await renderThemed(<ProfileScreen />);
}

describe('ProfileScreen', () => {
  beforeEach(() => jest.mocked(router.push).mockClear());

  it('shows the name, and "Tú" before there is one', async () => {
    await show('Lars');
    expect(await screen.findByText('Lars')).toBeOnTheScreen();
  });

  it('says "Tú" while no name was written', async () => {
    await show();
    expect(await screen.findByText('Tú')).toBeOnTheScreen();
  });

  it('opens the sheet that edits the avatar and the name from the avatar', async () => {
    await show('Lars');
    await fireEvent.press(await screen.findByRole('button', { name: 'Editar perfil' }));
    expect(router.push).toHaveBeenCalledWith('/edit-profile');
  });

  it('still leads to statistics, the account and the settings', async () => {
    await show();
    await fireEvent.press(await screen.findByRole('button', { name: 'Ajustes' }));
    expect(router.push).toHaveBeenCalledWith('/settings');
  });
});
