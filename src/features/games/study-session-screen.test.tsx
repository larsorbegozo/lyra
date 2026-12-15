import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { SESSION_ROUNDS } from '@/core/session';
import { audioSource } from '@/data/audio-source';
import { listReviewEvents } from '@/data/review-repository';
import { BUNDLED_PACKS } from '@/data/bundled-packs';
import { installPacks } from '@/data/install-packs';
import { migrate } from '@/data/migrate';
import { savePreference } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { createTestDatabase } from '@/data/test-database';
import { listWords } from '@/data/word-repository';
import { listUnuploadedStudySessions } from '@/data/study-session-repository';
import { loadPlacementPack, recordPlacement } from '@/features/placement/start-point';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { openSessionRunner } from './session-runner';
import { StudySessionScreen } from './study-session-screen';
import { FIRST_LESSON_NEW_WORDS, firstTaughtWord } from './test-first-lesson';
import type { SessionPlan } from './session-runner';
import type { GuidedSession } from './study-session-screen';
import { shownTerm } from '@/features/vocabulary/word-text';

// The results' taps are spaced out on purpose (`usePressGate`, tested on its own and in `results-flow.test.tsx`); these tests press
// one button after another in a few milliseconds.
jest.mock('@/ui/press-gate', () => ({ usePressGate: () => (action: () => void) => () => action() }));
jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
const mockPlayer = { replace: jest.fn(), play: jest.fn() };
jest.mock('expo-audio', () => ({
  useAudioPlayer: () => mockPlayer,
  useAudioPlayerStatus: () => ({ playing: false }),
}));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() }, Stack: { Screen: () => null }, useIsFocused: () => true }));

jest.setTimeout(30_000);

/** `startsAt` places the learner at that part (its index in the teaching order). */
async function openWith(install: boolean, guided?: GuidedSession, startsAt?: number, plan?: SessionPlan): Promise<SqlDatabase> {
  const db = createTestDatabase();
  await migrate(db);
  if (install) await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
  // Listening is its own test: here every round is read, chosen or written.
  if (install) await savePreference(db, 'listeningGames', false, new Date());
  if (startsAt !== undefined) {
    const pack = await loadPlacementPack(db);
    await recordPlacement(db, pack, startsAt, new Date());
  }
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<StudySessionScreen plan={plan} guided={guided} />);
  return db;
}

/**
 * Plays the whole session: reads every intro card, then answers each game right (picks the translation, writes the word,
 * matches pairs), until `done` titles the results.
 */
async function playThrough(db: SqlDatabase, done = 'Sesión completa') {
  const words = await listWords(db, 1000);
  for (let step = 0; step < 200; step += 1) {
    // The streak screen is the first of the results; the summary is titled by `done`.
    if (screen.queryByText(done) || screen.queryByLabelText(/^(Racha de|Día 1)/)) return;
    const next = screen.queryByRole('button', { name: /^(Continuar|Seguir)$/ });
    if (next) {
      await fireEvent.press(next);
      continue;
    }
    if (screen.queryByText('¿Qué significa?')) {
      const asked = words.find((word) => screen.queryByRole('header', { name: shownTerm(word) }));
      if (!asked) throw new Error('Elige el significado shows no known word.');
      await fireEvent.press(screen.getByRole('button', { name: asked.translations[0]! }));
      continue;
    }
    if (screen.queryByText('Completa la frase.')) {
      const asked = words.find((word) => word.exampleTranslation !== null && screen.queryByText(word.exampleTranslation));
      if (!asked) throw new Error('Completa la frase shows no known sentence.');
      await fireEvent.press(screen.getByRole('button', { name: asked.term }));
      continue;
    }
    if (screen.queryByLabelText('Tu respuesta') && screen.queryByRole('button', { name: 'Comprobar' })) {
      const asked = words.find((word) => screen.queryByRole('header', { name: word.translations[0] }));
      if (!asked) throw new Error('Escribe la palabra shows no known meaning.');
      await fireEvent.changeText(screen.getByLabelText('Tu respuesta'), asked.term);
      await fireEvent.press(screen.getByRole('button', { name: 'Comprobar' }));
      continue;
    }
    const prompt = screen.queryByText('Une cada palabra con su traducción.');
    if (!prompt) {
      await waitFor(() =>
        expect(screen.queryByText(new RegExp(`Continuar|¿Qué significa|Completa la frase|Une cada palabra|Escribe la palabra|${done}`))).toBeTruthy(),
      );
      continue;
    }
    for (const word of words) {
      const termName = word.hint === null ? shownTerm(word) : `${shownTerm(word)} (${word.hint})`;
      const term = screen.queryByRole('button', { name: termName });
      const translation = screen.queryByRole('button', { name: word.translations[0]! });
      if (term && translation && !term.props.accessibilityState?.disabled) {
        await fireEvent.press(term);
        await fireEvent.press(translation);
      }
    }
    await waitFor(() => expect(screen.queryByText('Une cada palabra con su traducción.')).toBeNull(), {
      timeout: 3000,
    });
  }
  throw new Error('The session did not finish.');
}

describe('StudySessionScreen', () => {
  it('introduces new words, plays Elige el significado rounds, saves one event per word and shows the results', async () => {
    const db = await openWith(true);
    expect(await screen.findByText('Palabra nueva')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Salir de la sesión' })).toBeOnTheScreen();

    // The first new word's recording plays by itself, once.
    const taught = await firstTaughtWord(db);
    const first = audioSource(taught.packId, taught.audio);
    expect(mockPlayer.replace).toHaveBeenCalledTimes(1);
    expect(mockPlayer.replace).toHaveBeenCalledWith(first);
    expect(mockPlayer.play).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    expect(await screen.findByText('¿Qué significa?')).toBeOnTheScreen();

    await playThrough(db);

    // The results come in order. First the streak screen: the day now counts, and it is the first line of the streak.
    expect(screen.getByLabelText(/^Día 1\. Todo empieza en algún sitio\. Esta semana: /)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    // Then the missions screen, on the days this short session completes one of the quests the date picked.
    if (screen.queryByText('Misiones y logros') !== null) {
      await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    }
    // Then the summary. Every word of this first session was new; it shows the part being studied, its stars lit.
    const newWords = FIRST_LESSON_NEW_WORDS;
    expect(screen.getByLabelText(`${newWords} palabras nuevas`)).toBeOnTheScreen();
    // Three events per word, one for each round: the first round of each is Elige el significado, and only the last rates.
    const events = await listReviewEvents(db);
    expect(events).toHaveLength(newWords * SESSION_ROUNDS.length);
    expect(events.filter((event) => event.exerciseType === 'choose-meaning')).toHaveLength(newWords);
    expect(events.filter((event) => event.rating !== null).map((event) => event.rating)).toEqual(Array(newWords).fill('good'));
    // The day's goal is not repeated on the summary.
    expect(screen.queryByText('Meta de hoy cumplida')).toBeNull();
    // The finished session is recorded, which is what counts the day.
    expect(await listUnuploadedStudySessions(db, 10)).toEqual([
      expect.objectContaining({ answers: newWords * SESSION_ROUNDS.length }),
    ]);

    await fireEvent.press(screen.getByRole('button', { name: 'Listo' }));
    expect(router.back).toHaveBeenCalled();
  });

  it('plans the size it is given and ends with one button when it is a step of something else', async () => {
    const guided = { onClose: jest.fn(), onResults: jest.fn(), onContinue: jest.fn() };
    const db = await openWith(true, guided, undefined, { kind: 'aprender', size: 3 });
    await screen.findByText('Palabra nueva');
    await fireEvent.press(screen.getByRole('button', { name: 'Salir de la sesión' }));
    expect(guided.onClose).toHaveBeenCalled();

    await playThrough(db);
    // Past the streak and missions screens, to the summary.
    while (!screen.queryByText('Sesión completa')) await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));
    expect(await listReviewEvents(db)).toHaveLength(3);
    expect(guided.onResults).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('button', { name: 'Listo' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
    expect(guided.onContinue).toHaveBeenCalled();
  });

  it('asks a placed learner the words before the start with no card, and teaches one that is missed', async () => {
    const db = await openWith(true, undefined, 3);
    // No intro card: the first thing is the question.
    expect(await screen.findByText('¿Qué significa?')).toBeOnTheScreen();
    expect(screen.queryByText('Palabra nueva')).toBeNull();
    const words = await listWords(db, 1000);
    const asked = words.find((word) => screen.queryByRole('header', { name: shownTerm(word) }))!;
    // The first check comes from the part just before the start.
    expect((await loadPlacementPack(db)).parts[2]!.wordIds).toContain(asked.id);
    const wrong = words.find((word) => {
      const name = word.translations[0]!;
      return word.id !== asked.id && screen.queryByRole('button', { name }) !== null;
    })!;
    await fireEvent.press(screen.getByRole('button', { name: wrong.translations[0]! }));
    await fireEvent.press(await screen.findByRole('button', { name: 'Continuar' }));

    // Missed, so now it is taught.
    expect(await screen.findByText('Palabra nueva')).toBeOnTheScreen();
    await waitFor(async () => expect(await listReviewEvents(db)).toHaveLength(1));
    expect((await listReviewEvents(db))[0]).toMatchObject({
      wordId: asked.id,
      exerciseType: 'quick-check',
      correct: false,
      rating: 'again',
    });
  });

  it('loads while held behind the intro, and asks nothing and plays nothing until it is let go', async () => {
    const db = createTestDatabase();
    await migrate(db);
    await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
    mockPlayer.play.mockClear();
    const view = await renderThemed(<StudySessionScreen held />);
    // Long enough for the session to load from the test database.
    await act(() => new Promise((resolve) => setTimeout(resolve, 1000)));
    expect(screen.queryByText('Palabra nueva')).toBeNull();
    expect(mockPlayer.play).not.toHaveBeenCalled();
    await view.rerender(<StudySessionScreen held={false} />);
    expect(await screen.findByText('Palabra nueva')).toBeOnTheScreen();
    expect(mockPlayer.play).toHaveBeenCalledTimes(1);
  });

  it('says there is nothing to study when no words are installed', async () => {
    await openWith(false);
    expect(await screen.findByText('Nada que estudiar')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
    expect(router.back).toHaveBeenCalled();
  });
});

describe('Repaso', () => {
  /** Teaches `words` words right now (three rounds each), as an Aprender session would, with listening games off. */
  async function taught(words: number): Promise<SqlDatabase> {
    const db = createTestDatabase();
    await migrate(db);
    await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
    await savePreference(db, 'listeningGames', false, new Date());
    const runner = await openSessionRunner({ db, now: () => new Date() });
    let session = await runner.begin({ kind: 'aprender', size: words * 3 });
    for (const item of session.queue) {
      session = await runner.submit(session, {
        wordId: item.wordId,
        exerciseType: 'choose-meaning',
        recallKind: 'recognition',
        correct: true,
        hintsUsed: 0,
        responseTimeMs: 900,
      });
    }
    return db;
  }

  it('practises taught words without rating them, says so on its results, and offers another round', async () => {
    const db = await taught(2);
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
    await renderThemed(<StudySessionScreen plan={{ kind: 'repaso', groupId: null }} />);
    await playThrough(db, 'Repaso completo');
    // It is the first session of the day, so its streak screen comes first, and the summary after it.
    while (!screen.queryByText('Repaso completo')) await fireEvent.press(screen.getByRole('button', { name: 'Seguir' }));

    expect(screen.queryByText('Palabra nueva')).toBeNull();
    expect(
      screen.getByText('Las palabras que aún no tocaban se practican sin contar para la meta.'),
    ).toBeOnTheScreen();
    const events = await listReviewEvents(db);
    expect(events.slice(6).map((event) => event.rating)).toEqual([null, null]);
    // It still counts the day.
    expect(await listUnuploadedStudySessions(db, 10)).toEqual([expect.objectContaining({ answers: 2 })]);

    await fireEvent.press(screen.getByRole('button', { name: 'Repasar otra vez' }));
    expect(await screen.findByRole('button', { name: 'Salir de la sesión' })).toBeOnTheScreen();
  });

  it('says there is nothing to practise before any word is taught', async () => {
    await openWith(true, undefined, undefined, { kind: 'repaso', groupId: null });
    expect(await screen.findByText('Nada que repasar')).toBeOnTheScreen();
  });
});

describe('listening in a session', () => {
  /** A session whose one review is a word last written correctly, so it is heard. */
  async function openOnListening(listeningGames = true) {
    const db = createTestDatabase();
    await migrate(db);
    await installPacks(db, BUNDLED_PACKS, new Date('2026-01-01T00:00:00.000Z'));
    const past = new Date(Date.now() - 400 * 24 * 60 * 60 * 1000);
    // The word is taught in three rounds, then reviewed and typed right, which graduates it.
    const taught = await openSessionRunner({ db, now: () => past });
    let session = await taught.begin({ kind: 'aprender', size: 3 });
    const wordId = session.queue[0]!.wordId;
    while (session.queue.length > 0) {
      session = await taught.submit(session, { wordId, exerciseType: 'choose-meaning', recallKind: 'recognition', correct: true, hintsUsed: 0, responseTimeMs: 900 });
    }
    const later = new Date(past.getTime() + 10 * 24 * 60 * 60 * 1000);
    const runner = await openSessionRunner({ db, now: () => later });
    const review = await runner.begin({ kind: 'aprender', size: 3 });
    await runner.submit(review, { wordId, exerciseType: 'type-word', recallKind: 'production', correct: true, hintsUsed: 0, responseTimeMs: 900 });
    if (!listeningGames) await savePreference(db, 'listeningGames', false, new Date());
    jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
    await renderThemed(<StudySessionScreen plan={{ kind: 'aprender', size: 1 }} guided={{ onClose: jest.fn(), onResults: jest.fn(), onContinue: jest.fn() }} />);
    return db;
  }

  it('moves the word to the end, to be written, when the learner cannot listen', async () => {
    const db = await openOnListening();
    await fireEvent.press(await screen.findByRole('button', { name: 'Ahora no puedo escuchar' }));
    expect(screen.queryByText('¿Qué significa lo que oyes?')).toBeNull();
    // The review comes back to be written, and nothing was answered.
    expect(await screen.findByText('Escribe la palabra.', { exact: false })).toBeOnTheScreen();
    expect(await listReviewEvents(db)).toHaveLength(4);
  });

  it('asks to write the word instead when listening games are off', async () => {
    await openOnListening(false);
    expect(await screen.findByText('Escribe la palabra.', { exact: false })).toBeOnTheScreen();
    expect(screen.queryByText('¿Qué significa lo que oyes?')).toBeNull();
  });
});
