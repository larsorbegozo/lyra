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

import { StatsScreen } from './stats-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { back: jest.fn() },
    Stack: { Screen: () => null },
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

const packSize = BUNDLED_PACKS[0]!.words.length;

async function database(answers: boolean[], finish = true): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  const runner = await openSessionRunner({ db, now: () => new Date() });
  let state = await runner.begin({ kind: 'aprender', size: answers.length });
  for (const [index, item] of [...state.queue].entries()) {
    state = await runner.submit(state, {
      wordId: item.wordId,
      exerciseType: 'choose-meaning',
      recallKind: 'recognition',
      correct: answers[index] ?? false,
      hintsUsed: 0,
      responseTimeMs: 800,
    });
  }
  if (finish) {
    // A wrong answer comes back once; answering the retries is what ends the session.
    for (const item of state.queue) {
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
  return db;
}

async function show(db: SqlDatabase) {
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<StatsScreen />);
}

describe('StatsScreen', () => {
  it('invites a first session when nothing was answered, over the words by state', async () => {
    await show(await database([]));
    expect(await screen.findByText(/Todavía no has respondido nada/)).toBeOnTheScreen();
    expect(screen.getByText('palabras que ya sabes')).toBeOnTheScreen();
    expect(screen.getByText('Nueva')).toBeOnTheScreen();
    expect(screen.getByText(new Intl.NumberFormat('es').format(packSize))).toBeOnTheScreen();
    expect(screen.queryByText('Esta semana')).toBeNull();
  });

  it('shows a one-day streak, the week, accuracy from the first tries and no retention yet', async () => {
    await show(await database([true, true, true, false]));
    expect(await screen.findByText('75 %', { exact: false })).toBeOnTheScreen();
    expect(screen.getByText('3 de 4 respuestas, a la primera')).toBeOnTheScreen();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0); // no word seen twice: retention is unknown, not 0 %
    expect(screen.getByText('1 día')).toBeOnTheScreen();
    expect(screen.getByText('Mejor: 1 día')).toBeOnTheScreen();
    expect(screen.getByText('4 respuestas')).toBeOnTheScreen();
    expect(screen.getByText('Aprendiendo')).toBeOnTheScreen();
  });

  it('counts no streak day for answers of a session that was not finished', async () => {
    await show(await database([true, true], false));
    expect(await screen.findByText('0 días')).toBeOnTheScreen();
    expect(screen.getByText('Mejor: 0 días')).toBeOnTheScreen();
  });

  it('closes back to Home', async () => {
    await show(await database([]));
    await fireEvent.press(await screen.findByRole('button', { name: 'Volver' }));
    expect(router.back).toHaveBeenCalled();
  });
});
