import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { saveDailyGoal } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { openSessionRunner } from '@/features/games/session-runner';
import { FIRST_LESSON_NEW_WORDS } from '@/features/games/test-first-lesson';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';
import type { ColorScheme } from '@/ui/theme';

import { HomeScreen } from './home-screen';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return {
    router: { push: jest.fn() },
    Stack: { Screen: () => null },
    useScrollToTop: jest.fn(),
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

async function show(db: SqlDatabase, scheme?: ColorScheme) {
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 42 });
  await renderThemed(<HomeScreen />, scheme);
}

/** The rings of the lit card's pulse. */
const rings = () => screen.queryAllByTestId('pulse-ring', { includeHiddenElements: true });

const packSize = BUNDLED_PACKS[0]!.words.length;

/** The night band at the top. It is drawn once its content is measured. */
async function horizonAfterLayout() {
  await fireEvent(await screen.findByTestId('horizon-content'), 'layout', {
    nativeEvent: { layout: { x: 0, y: 0, width: 350, height: 300 } },
  });
  return screen.queryByTestId('horizon', { includeHiddenElements: true });
}

describe('HomeScreen', () => {
  it('lets the splash go only once everything on it has loaded', async () => {
    const db = await database(true);
    await studyToday(db, 2);
    jest.mocked(SplashScreen.hide).mockClear();
    // One read that does not come back: the last piece of Home is still missing.
    let answer = () => {};
    const held = new Promise<void>((resolve) => {
      answer = resolve;
    });
    const slow: SqlDatabase = {
      ...db,
      getAllAsync: async (sql, params) => {
        if (sql.includes('FROM study_sessions')) await held;
        return db.getAllAsync(sql, params);
      },
    };

    await show(slow);
    await screen.findByRole('button', { name: /^Empezar/ });
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(SplashScreen.hide).not.toHaveBeenCalled();

    answer();
    await waitFor(() => expect(SplashScreen.hide).toHaveBeenCalled());
    expect(screen.getByText('2 flojas')).toBeOnTheScreen();
  });

  it.each(['light', 'dark'] as const)('puts the brand and Lyra on a night horizon in %s mode', async (scheme) => {
    await show(await database(true), scheme);
    expect(await horizonAfterLayout()).not.toBeNull();
  });

  it('offers a first session of new words and opens it', async () => {
    await show(await database(true));
    expect(await screen.findByRole('button', { name: `Empezar, ${FIRST_LESSON_NEW_WORDS} nuevas` })).toBeOnTheScreen();
    // The number is drawn large, apart from its words.
    expect(screen.getByText(String(FIRST_LESSON_NEW_WORDS), { includeHiddenElements: true })).toBeOnTheScreen();
    expect(rings()).toHaveLength(2);
    expect(screen.getByText('“¿Aprendemos algo nuevo?”')).toBeOnTheScreen();
    expect(screen.getByText(`${packSize} palabras en tu paquete`)).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: `Empezar, ${FIRST_LESSON_NEW_WORDS} nuevas` }));
    expect(router.push).toHaveBeenCalledWith('/session');
  });

  it('shows how close the next key is, gold once one is earned, and opens the key list', async () => {
    const db = await database(true);
    const pack = BUNDLED_PACKS[0]!;
    const part = pack.groups.find((group) => group.id === pack.starterGroupIds[0])!.parts[0]!;
    await show(db);
    await screen.findByRole('button', { name: new RegExp(`^Empezar, ${FIRST_LESSON_NEW_WORDS} nuevas`) });
    // Before any key, the chip says how close the next one is and opens the list of parts on their way to one.
    await fireEvent.press(screen.getByRole('button', { name: /^Sin llaves\. Próxima llave: 0 de \d+ palabras de / }));
    expect(router.push).toHaveBeenCalledWith('/keys');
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
    // A key not looked at yet: the chip says so, and a notice offers to use it until it is hidden.
    await fireEvent.press(await screen.findByRole('button', { name: '1 llave nueva. Elegir qué abrir' }));
    expect(router.push).toHaveBeenCalledWith('/keys');
    expect(screen.getByText('Tienes una llave')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Ocultar hasta la próxima llave' }));
    await waitFor(() => expect(screen.queryByText('Tienes una llave')).toBeNull());
    await show(db);
    expect(await screen.findByRole('button', { name: '1 llave nueva. Elegir qué abrir' })).toBeOnTheScreen();
    expect(screen.queryByText('Tienes una llave')).toBeNull();
  });

  it('opens the profile from beside the brand', async () => {
    await show(await database(true));
    await fireEvent.press(await screen.findByRole('button', { name: 'Tu perfil' }));
    expect(router.push).toHaveBeenCalledWith('/profile');
  });

  it('shows the language being learned and opens the language menu from it', async () => {
    await show(await database(true));
    await fireEvent.press(
      await screen.findByRole('button', { name: 'Idioma: inglés. Toca para cambiar de idioma.' }),
    );
    expect(router.push).toHaveBeenCalledWith('/languages');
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
    // The word just studied leaves its step, which is still the next one.
    expect(await screen.findByRole('button', { name: `Empezar, ${FIRST_LESSON_NEW_WORDS - 1} nuevas · 1 repaso` })).toBeOnTheScreen();
  });

  it('has Lyra offer a review when no new word is waiting', async () => {
    const db = await database(true);
    await studyToday(db, 3);
    await db.runAsync('UPDATE words SET deleted_at = ? WHERE id NOT IN (SELECT word_id FROM cards)', [
      new Date().toISOString(),
    ]);
    await db.runAsync('UPDATE cards SET due_at = ?', [new Date(0).toISOString()]);
    await show(db);
    expect(await screen.findByText('“¿Repasamos un poco?”')).toBeOnTheScreen();
  });

  it('says there is nothing pending when no words are installed, and hides the pack size', async () => {
    await show(await database(false));
    expect(await screen.findByText('Nada pendiente por ahora.')).toBeOnTheScreen();
    expect(screen.queryByText(/en tu paquete/)).toBeNull();
  });

  /** Teaches `words` new words today (three rounds each), answering the first `answered` items and finishing when all were. */
  async function studyToday(db: SqlDatabase, words: number, answered = words * 3) {
    const runner = await openSessionRunner({ db, now: () => new Date() });
    let session = await runner.begin({ kind: 'aprender', size: words * 3 });
    for (const item of session.queue.slice(0, answered)) {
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
    await studyToday(db, 3, 8);
    await show(db);
    expect(await screen.findByText('Meta: 6 de 20')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /Racha/ })).toBeNull();
  });

  it('shows the streak once a session is finished, and opens the stats from it', async () => {
    const db = await database(true);
    await studyToday(db, 3);
    await show(db);
    await fireEvent.press(await screen.findByRole('button', { name: 'Racha de 1 día, hoy cuenta' }));
    expect(router.push).toHaveBeenCalledWith('/stats');
  });

  it('says the goal is met', async () => {
    const db = await database(true);
    await saveDailyGoal(db, 10, new Date());
    await studyToday(db, 10);
    await show(db);
    // The calm card says it, so the goal line gives the count.
    expect(await screen.findByText('Meta de hoy cumplida')).toBeOnTheScreen();
    expect(screen.getByText('Meta: 10 de 10')).toBeOnTheScreen();
    expect(screen.getByText('“Meta cumplida. Lo demás es extra.”')).toBeOnTheScreen();
    // Only the lit card pulses.
    expect(rings()).toHaveLength(0);
    await fireEvent.press(screen.getByRole('button', { name: /^Otra sesión, Quedan \d+ / }));
    expect(router.push).toHaveBeenCalledWith('/session');
  });

  it('puts the card out when nothing is due, saying when the reviews come back', async () => {
    const db = await database(true);
    await studyToday(db, 20);
    // Every other word is left out, so the taught ones are all there is and none is due today.
    await db.runAsync('UPDATE words SET deleted_at = ? WHERE id NOT IN (SELECT word_id FROM cards)', [
      new Date().toISOString(),
    ]);

    await show(db);
    expect(await screen.findByText('Nada pendiente por ahora.')).toBeOnTheScreen();
    expect(screen.getByText(/vuelven? \d+ repasos?$/)).toBeOnTheScreen();
    expect(screen.getByText('“Todo al día. A descansar.”')).toBeOnTheScreen();
    expect(rings()).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /^(Empezar|Otra sesión)/ })).toBeNull();
  });

  it('leaves the Repaso tile out until a word is taught', async () => {
    await show(await database(true));
    await screen.findByRole('button', { name: new RegExp(`^Empezar, ${FIRST_LESSON_NEW_WORDS} nuevas`) });
    expect(screen.queryByRole('button', { name: /Repaso/ })).toBeNull();
  });

  it('counts the weak words on the Repaso tile, and opens a Repaso of every word', async () => {
    const db = await database(true);
    // Answered wrong, so both words stay Aprendiendo.
    const runner = await openSessionRunner({ db, now: () => new Date() });
    let session = await runner.begin({ kind: 'aprender', size: 6 });
    while (session.queue.length > 0) {
      session = await runner.submit(session, {
        wordId: session.queue[0]!.wordId,
        exerciseType: 'word-match',
        recallKind: 'recognition',
        correct: false,
        hintsUsed: 0,
        responseTimeMs: 1000,
      });
    }

    await show(db);
    expect(await screen.findByText('2 flojas')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: /Repaso/ }));
    expect(router.push).toHaveBeenCalledWith('/repaso');
  });

  it('keeps the Repaso tile when no word is weak', async () => {
    const db = await database(true);
    await studyToday(db, 2);
    await db.runAsync(`UPDATE cards SET phase = 'review', memory = json_set(memory, '$.stability', 30)`, []);

    await show(db);
    expect(await screen.findByText('Repasa tus palabras')).toBeOnTheScreen();
  });
});
