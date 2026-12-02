import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { migrate } from '@/data/migrate';
import { loadProfile, saveProfile } from '@/data/settings-repository';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { ProfileEditScreen } from './profile-edit-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

async function show(saved?: { name: string; avatar: 'auto' | 'constellation-2' }) {
  const db = createTestDatabase();
  await migrate(db);
  if (saved) await saveProfile(db, saved, new Date('2026-02-01T09:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 42 });
  await renderThemed(<ProfileEditScreen />);
  return db;
}

describe('ProfileEditScreen', () => {
  beforeEach(() => jest.mocked(router.back).mockClear());

  it('shows the saved choice: the initial first, selected, then the eight constellations', async () => {
    await show({ name: 'Lars', avatar: 'auto' });
    expect(await screen.findByRole('button', { name: 'Tu inicial' })).toBeSelected();
    expect(screen.getAllByRole('button', { name: /^Constelación \d$/ })).toHaveLength(8);
    expect(screen.getByDisplayValue('Lars')).toBeOnTheScreen();
    expect(screen.getByText('4 de 20')).toBeOnTheScreen();
  });

  it('saves the new name and avatar, and closes', async () => {
    const db = await show();
    await fireEvent.press(await screen.findByRole('button', { name: 'Constelación 2' }));
    expect(screen.getByRole('button', { name: 'Constelación 2' })).toBeSelected();
    await fireEvent.changeText(screen.getByLabelText('Nombre'), 'Ana');
    // Nothing is stored until "Guardar".
    expect(await loadProfile(db)).toEqual({ name: '', avatar: 'auto' });
    await fireEvent.press(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(router.back).toHaveBeenCalled());
    expect(await loadProfile(db)).toEqual({ name: 'Ana', avatar: 'constellation-2' });
  });

  it('drops the change when the sheet is closed by the scrim', async () => {
    const db = await show({ name: 'Lars', avatar: 'auto' });
    await fireEvent.changeText(await screen.findByLabelText('Nombre'), 'Otro');
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar sin guardar' }));
    expect(router.back).toHaveBeenCalled();
    expect(await loadProfile(db)).toEqual({ name: 'Lars', avatar: 'auto' });
  });
});
