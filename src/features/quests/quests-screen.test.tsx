import { screen, waitFor } from '@testing-library/react-native';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { loadQuestsSeen } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { openSessionRunner } from '@/features/games/session-runner';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { QuestsScreen } from './quests-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    useScrollToTop: () => {},
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

async function database(): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  return db;
}

/** Answers a short session right, to the end. */
async function study(db: SqlDatabase): Promise<void> {
  const runner = await openSessionRunner({ db, now: () => new Date() });
  let state = await runner.begin({ kind: 'aprender', size: 3 });
  for (const item of [...state.queue]) {
    state = await runner.submit(state, {
      wordId: item.wordId,
      exerciseType: 'choose-meaning',
      recallKind: 'recognition',
      correct: true,
      hintsUsed: 0,
      responseTimeMs: 800,
    });
  }
  await runner.finish(state);
}

async function show(db: SqlDatabase) {
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<QuestsScreen />);
}

describe('QuestsScreen', () => {
  it('shows today, this week and every achievement to a new learner', async () => {
    await show(await database());
    expect(await screen.findByText('Hoy')).toBeOnTheScreen();
    expect(screen.getByText('Esta semana')).toBeOnTheScreen();
    expect(screen.getByText('Logros')).toBeOnTheScreen();
    expect(screen.getByText('Nuevas mañana')).toBeOnTheScreen();
    expect(screen.getByLabelText('Primera sesión, 0 de 1')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('remembers what it showed, for the next visit to move from', async () => {
    const db = await database();
    await study(db);
    await show(db);
    await screen.findByText('Hoy');
    // Three quests of the day and two of the week.
    await waitFor(async () => expect(Object.keys(await loadQuestsSeen(db))).toHaveLength(5));
  });

  it('opens with Lyra saying how today stands', async () => {
    await show(await database());
    expect(await screen.findByLabelText(/ 0 de 3 hoy$/)).toBeOnTheScreen();
  });

  it('lists the quest of the day first, then the medium one and the easy one', async () => {
    await show(await database());
    await screen.findByText('Hoy');
    const daily = screen.getAllByLabelText(/(^Misión del día, difícil: |, (Media|Fácil)$)/);
    expect(daily.map((card) => String(card.props.accessibilityLabel))).toEqual([
      expect.stringMatching(/^Misión del día, difícil: /),
      expect.stringMatching(/, Media$/),
      expect.stringMatching(/, Fácil$/),
    ]);
    expect(screen.getByText('Misión del día · Difícil')).toBeOnTheScreen();
  });

  it('marks what a finished session earned, first in the achievements', async () => {
    const db = await database();
    await study(db);
    await show(db);
    expect(await screen.findByLabelText(/^Primera sesión, Conseguido el /)).toBeOnTheScreen();
  });

  it('says so when the quests cannot be read', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    await show(createTestDatabase());
    expect(await screen.findByText(/No se pudieron cargar las misiones/)).toBeOnTheScreen();
    error.mockRestore();
  });
});
