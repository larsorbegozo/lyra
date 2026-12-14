import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { loadPlacementOfferSeen, saveStartLevel } from '@/data/settings-repository';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { LevelScreen } from './level-screen';
import { PlacementOffer, usePlacementOffer } from './placement-offer';

import { loadPlacementPack, recordPlacement } from './start-point';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn(), back: jest.fn() },
    Stack: { Screen: () => null },
    useLocalSearchParams: jest.fn(() => ({})),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
    useIsFocused: () => true,
  };
});

/** The card with its own data, as Home puts them together. */
function Offer() {
  return <PlacementOffer loaded={usePlacementOffer(useDatabase().db)} />;
}

async function database() {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  return { db, pack: await loadPlacementPack(db) };
}

describe('LevelScreen', () => {
  it('explains the test, in the language being learned, and starts it', async () => {
    await database();
    await renderThemed(<LevelScreen />);
    expect(await screen.findByText(/preguntas sobre palabras en inglés/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar la prueba' }));
    expect(screen.getByText('Unas 20 palabras, unos 2 minutos.')).toBeOnTheScreen();
  });

  it('goes back when the learner says not now', async () => {
    await database();
    await renderThemed(<LevelScreen />);
    await fireEvent.press(screen.getByRole('button', { name: 'Ahora no' }));
    expect(router.back).toHaveBeenCalled();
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
    await renderThemed(<Offer />);
    await fireEvent.press(await screen.findByRole('button', { name: 'Hacer la prueba' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/level', params: { start: 'test' } });
    expect(screen.queryByText('Nueva: prueba de nivel')).toBeNull();
    await waitFor(async () => expect(await loadPlacementOfferSeen(db)).toBe(true));
  });

  it('says nothing to a learner who started from zero or already has a start point', async () => {
    const zero = await database();
    await saveStartLevel(zero.db, 'from-zero', new Date());
    await renderThemed(<Offer />);
    expect(screen.queryByText('Nueva: prueba de nivel')).toBeNull();

    const placed = await database();
    await saveStartLevel(placed.db, 'know-some', new Date());
    await recordPlacement(placed.db, placed.pack, 2, new Date());
    await renderThemed(<Offer />);
    await waitFor(() => expect(screen.queryByText('Nueva: prueba de nivel')).toBeNull());
  });
});
