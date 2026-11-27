import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { loadPlacement } from '@/data/placement-repository';
import { loadPlacementOfferSeen, saveStartLevel } from '@/data/settings-repository';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { LevelScreen } from './level-screen';
import { PlacementOffer } from './placement-offer';
import { loadPlacementPack, recordPlacement } from './start-point';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn() },
    Stack: { Screen: () => null },
    useLocalSearchParams: jest.fn(() => ({})),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

const chapters = BUNDLED_PACKS[0]!.chapters;
const startsAt = (index: number) => `Empiezas en ${chapters[index]!.title}`;

async function database() {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  return { db, pack: await loadPlacementPack(db) };
}

describe('LevelScreen', () => {
  it('chooses a chapter and goes back to the start', async () => {
    const { db, pack } = await database();
    await renderThemed(<LevelScreen />);
    expect(await screen.findByText(startsAt(0))).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Elegir capítulo' }));
    await fireEvent.press(await screen.findByRole('radio', { name: new RegExp(`^${chapters[4]!.title}\\.`) }));
    expect(await screen.findByText(startsAt(4))).toBeOnTheScreen();
    expect(await loadPlacement(db, pack.packId)).toMatchObject({ source: 'manual' });

    await fireEvent.press(screen.getByRole('button', { name: 'Empezar desde el principio' }));
    expect(await screen.findByText(startsAt(0))).toBeOnTheScreen();
    expect(await loadPlacement(db, pack.packId)).toMatchObject({ source: 'from-zero' });
  });

  it('opens on the test when asked to', async () => {
    await database();
    jest.mocked(useLocalSearchParams).mockReturnValueOnce({ start: 'test' });
    await renderThemed(<LevelScreen />);
    expect(screen.getByText('Unas 20 palabras, unos 2 minutos.')).toBeOnTheScreen();
  });
});

describe('PlacementOffer', () => {
  it('offers the test once to someone who knew some before it existed', async () => {
    const { db } = await database();
    await saveStartLevel(db, 'know-some', new Date());
    await renderThemed(<PlacementOffer />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Hacer la prueba' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/level', params: { start: 'test' } });
    expect(screen.queryByText('Nueva: prueba de nivel')).toBeNull();
    await waitFor(async () => expect(await loadPlacementOfferSeen(db)).toBe(true));
  });

  it('says nothing to a learner who started from zero or already has a start point', async () => {
    const zero = await database();
    await saveStartLevel(zero.db, 'from-zero', new Date());
    await renderThemed(<PlacementOffer />);
    expect(screen.queryByText('Nueva: prueba de nivel')).toBeNull();

    const placed = await database();
    await saveStartLevel(placed.db, 'know-some', new Date());
    await recordPlacement(placed.db, placed.pack, placed.pack.chapters[2]!.id, 'test', new Date());
    await renderThemed(<PlacementOffer />);
    await waitFor(() => expect(screen.queryByText('Nueva: prueba de nivel')).toBeNull());
  });
});
