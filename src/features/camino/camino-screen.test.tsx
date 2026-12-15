import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { ZONE_COUNT } from '@/core/path';
import { openSessionRunner } from '@/features/games/session-runner';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { ZONE_SCENES } from './camino-scene';
import { CaminoScreen } from './camino-screen';
import { sessionScene } from '@/features/games/session-scenes';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn() },
    useIsFocused: () => true,
    // Focus is the first render in a test; the app re-runs it every time Inicio comes back into view.
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

async function database(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  return db;
}

async function show(db: SqlDatabase) {
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 42 });
  await renderThemed(<CaminoScreen />);
}

/** Answers the first `count` items of a session right, without finishing it. */
async function study(db: SqlDatabase, count: number) {
  const runner = await openSessionRunner({ db, now: () => new Date(), random: () => 0 });
  let state = await runner.begin({ kind: 'aprender' });
  for (let i = 0; i < count && state.queue[0] !== undefined; i += 1) {
    const { wordId } = state.queue[0];
    state = await runner.submit(state, { wordId, exerciseType: 'word-match', recallKind: 'recognition', correct: true, hintsUsed: 0, responseTimeMs: 1500 });
  }
}

describe('CaminoScreen', () => {
  it('has a scene for every zone', () => {
    expect(ZONE_SCENES).toHaveLength(ZONE_COUNT);
  });

  it('starts the session from the next node and shows the goal, and no way into practice before a word is taught', async () => {
    await show(await database());

    await fireEvent.press(await screen.findByRole('button', { name: /^Empezar ·/ }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/session', params: expect.objectContaining({ name: expect.any(String), number: 1 }) });
    // The group's own id in the pack, which has a scene before the session.
    const pushed = jest.mocked(router.push).mock.lastCall?.[0];
    const group = typeof pushed === 'object' ? (pushed.params as { group?: string }).group : undefined;
    expect(sessionScene(group)).not.toBeNull();
    expect(await screen.findByText(/^Meta: 0 de \d+/)).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Repaso|Contrarreloj/ })).toBeNull();
  });

  it('opens Repaso and Contrarreloj from the corner once words are taught', async () => {
    const db = await database();
    await study(db, 40);
    await show(db);

    await fireEvent.press(await screen.findByRole('button', { name: /^Repaso/ }));
    expect(router.push).toHaveBeenCalledWith('/repaso');
    expect(screen.getByRole('button', { name: /^Contrarreloj/ })).toBeOnTheScreen();
  });
});
