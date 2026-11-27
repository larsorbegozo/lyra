import { act, fireEvent, screen } from '@testing-library/react-native';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { loadPlacement } from '@/data/placement-repository';
import { listCards, listReviewEvents } from '@/data/review-repository';
import { createTestDatabase } from '@/data/test-database';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { PlacementScreen } from './placement-screen';
import { loadPlacementPack, recordPlacement, startFromZero } from './start-point';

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

    expect(await screen.findByText(/^Empiezas en /)).toBeOnTheScreen();
    expect(screen.getByText('Empezamos por el principio. Así no se te escapa nada.')).toBeOnTheScreen();
    const events = await listReviewEvents(db);
    expect(events).toHaveLength(asked);
    expect(events.every((event) => event.exerciseType === 'placement-test' && event.rating === null && !event.correct)).toBe(true);
    expect(await listCards(db)).toEqual(new Map());
    const pack = await loadPlacementPack(db);
    expect(await loadPlacement(db, pack.packId)).toMatchObject({ source: 'test', startChapterId: pack.chapters[0].id });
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

describe('startFromZero', () => {
  it('records nothing without an earlier placement, and moves the start back after one', async () => {
    const { db } = await show();
    const pack = await loadPlacementPack(db);
    await startFromZero(db, new Date('2026-02-01T00:00:00.000Z'));
    expect(await loadPlacement(db, pack.packId)).toBeNull();
    await recordPlacement(db, pack, pack.chapters[3].id, 'test', new Date('2026-02-02T00:00:00.000Z'));
    await startFromZero(db, new Date('2026-02-03T00:00:00.000Z'));
    expect(await loadPlacement(db, pack.packId)).toMatchObject({ source: 'from-zero', startChapterId: pack.chapters[0].id });
  });
});
