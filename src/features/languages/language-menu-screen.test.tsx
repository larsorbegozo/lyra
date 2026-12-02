import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { LanguageMenuScreen } from './language-menu-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { back: jest.fn() },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

async function show() {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 42 });
  await renderThemed(<LanguageMenuScreen />);
}

describe('LanguageMenuScreen', () => {
  beforeEach(() => jest.mocked(router.back).mockClear());

  it("shows the language being learned, selected, from the learner's language", async () => {
    await show();
    expect(screen.getByRole('header', { name: '¿Qué quieres aprender?' })).toBeOnTheScreen();
    expect(await screen.findByText('Desde español')).toBeOnTheScreen();
    const current = screen.getByRole('button', { name: 'Inglés, seleccionado. 0 estrellas · 3 grupos' });
    expect(current).toBeSelected();
  });

  it('shows the languages to come as "Pronto", with nothing to press', async () => {
    await show();
    for (const name of ['Portugués', 'Francés', 'Italiano', 'Alemán']) {
      const row = await screen.findByLabelText(`${name}, pronto`);
      expect(row).not.toHaveProp('accessibilityRole', 'button');
    }
  });

  it('closes when the current language or the scrim is pressed', async () => {
    await show();
    await fireEvent.press(await screen.findByRole('button', { name: /Inglés, seleccionado/ }));
    await fireEvent.press(screen.getByRole('button', { name: 'Cerrar' }));
    expect(router.back).toHaveBeenCalledTimes(2);
  });
});
