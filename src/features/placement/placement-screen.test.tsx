import { act, fireEvent, screen } from '@testing-library/react-native';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { loadKeyState, openStarterParts } from '@/data/part-unlock-repository';
import { loadPlacement } from '@/data/placement-repository';
import { listCards, listReviewEvents } from '@/data/review-repository';
import { createTestDatabase } from '@/data/test-database';
import { listStartingGroups } from '@/data/word-repository';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { PlacementScreen } from './placement-screen';
import { loadPlacementPack, recordPlacement } from './start-point';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));

async function show() {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 0 });
  const props = { onBack: jest.fn(), onFromZero: jest.fn(), onPlaced: jest.fn(), onContinue: jest.fn() };
  const view = await renderThemed(<PlacementScreen {...props} />);
  return { db, props, view };
}

/** Taps "I don't know" until the result shows; returns how many words were asked. */
async function dontKnowEverything(): Promise<number> {
  let asked = 0;
  for (; asked <= 30; asked += 1) {
    const button = screen.queryByRole('button', { name: 'No lo sé' });
    if (button === null) return asked;
    await fireEvent.press(button);
    // Long enough for the answer to be stored and the beat before the next word.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 200)));
  }
  throw new Error('The test never ended.');
}

describe('PlacementScreen', () => {
  it('introduces the test and lets the learner start from zero instead', async () => {
    const { props } = await show();
    expect(screen.getByText('Unas 20 palabras, unos 2 minutos.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Mejor empiezo de cero' }));
    expect(props.onFromZero).toHaveBeenCalled();
    expect(props.onPlaced).not.toHaveBeenCalled();
  });

  it('stores every answer unrated, teaches nothing and places the learner at the end', async () => {
    const { db, props } = await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar' }));
    await screen.findByText('¿Qué significa?');
    const asked = await dontKnowEverything();

    expect(await screen.findByText('Prueba terminada')).toBeOnTheScreen();
    expect(screen.getByText('Empezamos por el principio. Así no se te escapa nada.')).toBeOnTheScreen();
    const events = await listReviewEvents(db);
    expect(events).toHaveLength(asked);
    expect(events.every((event) => event.exerciseType === 'placement-test' && event.rating === null && !event.correct)).toBe(true);
    expect(await listCards(db)).toEqual(new Map());
    const pack = await loadPlacementPack(db);
    expect(await loadPlacement(db, pack.packId)).toMatchObject({ source: 'test', startChapterId: pack.parts[0]!.id });
    // Nothing known, nothing opened.
    expect((await loadKeyState(db, pack.packId)).placedPartIds.size).toBe(0);
    expect(props.onPlaced).toHaveBeenCalledTimes(1);

    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    expect(props.onContinue).toHaveBeenCalled();
  }, 20_000);

  it('places nothing when the learner leaves halfway', async () => {
    const { db, props } = await show();
    await fireEvent.press(screen.getByRole('button', { name: 'Empezar' }));
    await screen.findByText('¿Qué significa?');
    await fireEvent.press(screen.getByRole('button', { name: 'No lo sé' }));
    await act(async () => new Promise((resolve) => setTimeout(resolve, 200)));
    await fireEvent.press(screen.getByRole('button', { name: 'Salir de la sesión' }));
    expect(props.onBack).toHaveBeenCalled();
    expect(await listReviewEvents(db)).toHaveLength(1);
    expect(await loadPlacement(db, (await loadPlacementPack(db)).packId)).toBeNull();
  });
});

describe('recordPlacement', () => {
  it('opens every part before the start one, and a later test only adds to them', async () => {
    const { db } = await show();
    const pack = await loadPlacementPack(db);
    const placed = async () => [...(await loadKeyState(db, pack.packId)).placedPartIds].sort();
    const upTo = (count: number) => pack.parts.slice(0, count).map((part) => part.id).sort();

    expect(await recordPlacement(db, pack, 5, new Date('2026-02-01T00:00:00.000Z'))).toBe(5);
    expect(await placed()).toEqual(upTo(5));
    expect(await recordPlacement(db, pack, 2, new Date('2026-02-02T00:00:00.000Z'))).toBe(0);
    expect(await placed()).toEqual(upTo(5));
    expect(await recordPlacement(db, pack, 7, new Date('2026-02-03T00:00:00.000Z'))).toBe(2);
    expect(await placed()).toEqual(upTo(7));
  });

  it('offers to choose only groups with a part still closed', async () => {
    const { db } = await show();
    const pack = await loadPlacementPack(db);
    const all = await listStartingGroups(db);
    // Everything but the last part.
    await recordPlacement(db, pack, pack.parts.length - 1, new Date('2026-02-01T00:00:00.000Z'));
    const left = await listStartingGroups(db);
    expect(all.length).toBeGreaterThan(1);
    expect(left).toHaveLength(1);
  });

  it('leaves the free picks to use, each on a part beyond what the test opened', async () => {
    const { db } = await show();
    const pack = await loadPlacementPack(db);
    // The test goes through the suggested groups' first parts first, so the picks go to groups beyond them.
    const { starterGroupIds, groups } = BUNDLED_PACKS[0]!;
    await recordPlacement(db, pack, starterGroupIds.length, new Date('2026-02-01T00:00:00.000Z'));
    const before = await loadKeyState(db, pack.packId);
    expect(before.freePicks).toBe(3);

    const groupIds = groups
      .filter((group) => !starterGroupIds.includes(group.id))
      .slice(0, 3)
      .map((group) => `${pack.packId}/${group.id}`);
    await openStarterParts(db, { ...pack, groupIds }, new Date('2026-02-02T00:00:00.000Z'));
    const after = await loadKeyState(db, pack.packId);
    expect(after.freePicks).toBe(0);
    expect(after.openPartIds.size).toBe(before.openPartIds.size + 3);
  });
});
