import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { openSessionRunner } from '@/features/games/session-runner';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { HomeScreen } from './home-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn() },
    Stack: { Screen: () => null },
    // Focus is the first render in a test; the app re-runs it every time Home comes back into view.
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

async function database(install: boolean): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  if (install) await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  return db;
}

async function show(db: SqlDatabase) {
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 42 });
  await renderThemed(<HomeScreen />);
}

const packSize = BUNDLED_PACKS[0]!.words.length;

describe('HomeScreen', () => {
  it('offers a first session of new words and opens it', async () => {
    await show(await database(true));
    expect(await screen.findByText('20 nuevas')).toBeOnTheScreen();
    expect(screen.getByText(`${packSize} palabras en tu paquete`)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Empezar' }));
    expect(router.push).toHaveBeenCalledWith('/session');
  });

  it('links to the list of words', async () => {
    await show(await database(true));
    await fireEvent.press(await screen.findByRole('button', { name: 'Palabras' }));
    expect(router.push).toHaveBeenCalledWith('/words');
  });

  it('links to the settings', async () => {
    await show(await database(true));
    await fireEvent.press(await screen.findByRole('button', { name: 'Ajustes' }));
    expect(router.push).toHaveBeenCalledWith('/settings');
  });

  it('links to the stats', async () => {
    await show(await database(true));
    await fireEvent.press(await screen.findByRole('button', { name: 'Estadísticas' }));
    expect(router.push).toHaveBeenCalledWith('/stats');
  });

  it('counts the reviews that are due next to the new words', async () => {
    const db = await database(true);
    const past = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const runner = await openSessionRunner({ db, now: () => past });
    let session = await runner.begin(3);
    for (const item of [...session.queue]) {
      session = await runner.submit(session, {
        wordId: item.wordId,
        exerciseType: 'word-match',
        recallKind: 'recognition',
        correct: true,
        hintsUsed: 0,
        responseTimeMs: 1000,
      });
    }

    await show(db);
    expect(await screen.findByText('17 nuevas · 3 repasos')).toBeOnTheScreen();
  });

  it('says there is nothing pending when no words are installed, and hides the pack size', async () => {
    await show(await database(false));
    expect(await screen.findByText('Nada pendiente por ahora.')).toBeOnTheScreen();
    expect(screen.queryByText(/en tu paquete/)).toBeNull();
  });
});
