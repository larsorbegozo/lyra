import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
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
    router: { push: jest.fn(), back: jest.fn() },
    Stack: { Screen: () => null },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});
jest.mock('expo-haptics', () => ({}));

async function open(withPack = false) {
  const db = createTestDatabase();
  await migrate(db);
  if (withPack) await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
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

  it('starts with a daily goal of 20 and saves the one chosen', async () => {
    const db = await open();
    expect(await screen.findByRole('radio', { name: '20 respuestas al día', checked: true })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('radio', { name: '50 respuestas al día' }));
    await waitFor(async () => expect(await loadDailyGoal(db)).toBe(50));
    expect(screen.getByRole('radio', { name: '50 respuestas al día', checked: true })).toBeOnTheScreen();
  });

  it("shows where teaching starts and opens Nivel", async () => {
    await open(true);
    const chapters = BUNDLED_PACKS[0]!.chapters;
    expect(await screen.findByText(`Capítulo 1 de ${chapters.length} · ${chapters[0]!.title}`)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Nivel' }));
    expect(router.push).toHaveBeenCalledWith('/level');
  });

  it('links to the credits', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Créditos' }));
    expect(router.push).toHaveBeenCalledWith('/credits');
  });
});
