import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { saveDailyGoal } from '@/data/settings-repository';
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

  it('shows the keys next to the streak while the learner holds one, and opens the key list', async () => {
    const db = await database(true);
    const pack = BUNDLED_PACKS[0]!;
    const part = pack.groups.find((group) => group.id === pack.starterGroupIds[0])!.parts[0]!;
    await show(db);
    await screen.findByText('20 nuevas');
    expect(screen.queryByRole('button', { name: /llaves?\. / })).toBeNull();
    // Finishing a part (80% of its words learned on two days) earns a key.
    for (const wordId of part.wordIds) {
      for (const day of ['2026-01-01', '2026-01-02']) {
        await db.runAsync(
          `INSERT INTO review_events (id, word_id, exercise_type, rating, correct, hints_used, response_time_ms,
             answered_at, local_date, device_id, target_language, learner_language, pack_version)
           VALUES (?, ?, 'word-match', 'good', 1, 0, 900, ?, ?, 'd', ?, ?, ?)`,
          [
            `${wordId}-${day}`,
            wordId,
            `${day}T10:00:00.000Z`,
            day,
            pack.targetLanguage,
            pack.learnerLanguage,
            pack.version,
          ],
        );
      }
    }
    await show(db);
    await fireEvent.press(await screen.findByRole('button', { name: '1 llave. Elegir qué abrir' }));
    expect(router.push).toHaveBeenCalledWith('/keys');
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
    let session = await runner.begin({ kind: 'aprender', size: 3 });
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

  /** Answers `count` words today in a session of `size`, finishing it when all were answered. */
  async function studyToday(db: SqlDatabase, size: number, count: number) {
    const runner = await openSessionRunner({ db, now: () => new Date() });
    let session = await runner.begin({ kind: 'aprender', size: size });
    for (const item of session.queue.slice(0, count)) {
      session = await runner.submit(session, {
        wordId: item.wordId,
        exerciseType: 'word-match',
        recallKind: 'recognition',
        correct: true,
        hintsUsed: 0,
        responseTimeMs: 1000,
      });
    }
    await runner.finish(session);
  }

  it('shows the daily goal and no streak before a session was finished', async () => {
    const db = await database(true);
    await studyToday(db, 3, 2);
    await show(db);
    expect(await screen.findByText('Meta de hoy: 2 de 20')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Racha/ })).toBeNull();
  });

  it('shows the streak once a session is finished, and opens the stats from it', async () => {
    const db = await database(true);
    await studyToday(db, 3, 3);
    await show(db);
    await fireEvent.press(await screen.findByRole('button', { name: 'Racha de 1 día, hoy cuenta' }));
    expect(router.push).toHaveBeenCalledWith('/stats');
  });

  it('says the goal is met', async () => {
    const db = await database(true);
    await saveDailyGoal(db, 10, new Date());
    await studyToday(db, 10, 10);
    await show(db);
    expect(await screen.findByText('Meta de hoy cumplida')).toBeOnTheScreen();
  });

  it('leaves the Repaso row out until a word is taught', async () => {
    await show(await database(true));
    await screen.findByText('20 nuevas');
    expect(screen.queryByRole('button', { name: /Repaso/ })).toBeNull();
  });

  it('counts the weak words on the Repaso row, and opens a Repaso of every word', async () => {
    const db = await database(true);
    // Answered wrong, so both words stay Aprendiendo.
    const runner = await openSessionRunner({ db, now: () => new Date() });
    let session = await runner.begin({ kind: 'aprender', size: 2 });
    for (const item of [...session.queue]) {
      session = await runner.submit(session, {
        wordId: item.wordId,
        exerciseType: 'word-match',
        recallKind: 'recognition',
        correct: false,
        hintsUsed: 0,
        responseTimeMs: 1000,
      });
    }

    await show(db);
    expect(await screen.findByText('2 palabras flojas')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /Repaso/ }));
    expect(router.push).toHaveBeenCalledWith('/repaso');
  });

  it('keeps the Repaso row when no word is weak', async () => {
    const db = await database(true);
    await studyToday(db, 2, 2);
    await db.runAsync(`UPDATE cards SET phase = 'review', memory = json_set(memory, '$.stability', 30)`, []);

    await show(db);
    expect(await screen.findByText('Repasa tus palabras')).toBeOnTheScreen();
  });
});
