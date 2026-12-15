import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { saveProfile } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { createI18n } from '@/i18n/create-i18n';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { TabHeader } from './tab-header';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn() },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

createI18n('es');

async function show(db: SqlDatabase) {
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<TabHeader />, 'dark');
}

async function emptyDatabase(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  return db;
}

describe('TabHeader', () => {
  beforeEach(() => jest.mocked(router.push).mockClear());

  it("shows the app's name until the learner has chosen one", async () => {
    await show(await emptyDatabase());
    expect(await screen.findByText('Lyra')).toBeTruthy();
  });

  it("shows the learner's name and opens Perfil from it", async () => {
    const db = await emptyDatabase();
    await saveProfile(db, { name: 'Lars', avatar: 'auto' }, new Date('2026-01-01T00:00:00.000Z'));
    await show(db);
    fireEvent.press(await screen.findByLabelText('Tu perfil'));
    expect(screen.getByText('Lars')).toBeTruthy();
    expect(router.push).toHaveBeenCalledWith('/profile');
  });

  it('opens the language menu from the name and Ajustes from the gear', async () => {
    const db = await emptyDatabase();
    await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
    await show(db);
    fireEvent.press(await screen.findByLabelText(/^Idioma/));
    expect(router.push).toHaveBeenCalledWith('/languages');
    fireEvent.press(screen.getByLabelText('Ajustes'));
    expect(router.push).toHaveBeenCalledWith('/settings');
  });
});
