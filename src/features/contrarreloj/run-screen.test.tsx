import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { AccessibilityInfo } from 'react-native';

import * as reviews from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listUnuploadedStudySessions } from '@/data/study-session-repository';
import { listAllWords } from '@/data/word-repository';
import { useDatabase } from '@/features/startup/database-provider';
import { shownTerm, shownTranslation } from '@/features/vocabulary/word-text';
import { renderThemed } from '@/ui/render-themed';

import { ContrarrelojRunScreen } from './run-screen';
import { databaseWithTaughtWords } from './test-taught';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(), useAudioPlayerStatus: jest.fn(), createAudioPlayer: () => ({ seekTo: () => Promise.resolve(), play: jest.fn() }) }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));
let mockFormat: string | undefined;
let mockClock: string | undefined;
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), dismissTo: jest.fn() },
  Stack: { Screen: () => null },
  useIsFocused: () => true,
  useLocalSearchParams: () => ({ format: mockFormat, clock: mockClock }),
}));

// The intro that precedes a run has its own test (run-intro.test.tsx); here the run starts at once.
jest.mock('@/features/games/intro-gate', () => ({ IntroGate: ({ children }: { children: (held: boolean) => unknown }) => children(false) }));

jest.setTimeout(30_000);

async function open(taught: number): Promise<SqlDatabase> {
  const db = await databaseWithTaughtWords(taught);
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<ContrarrelojRunScreen />);
  return db;
}

const runAnswers = async (db: SqlDatabase) => (await reviews.listReviewEvents(db)).filter((event) => event.runId !== undefined);
const yes = () => screen.getByRole('button', { name: 'Sí' });

/** Waits out the start count. */
const playing = () => screen.findByRole('button', { name: 'Sí' }, { timeout: 5000 });

/** The word Elige entre 4 asks: the header under the one with what to do. */
const headword = () => screen.getAllByRole('header')[1]!;

describe('ContrarrelojRunScreen', () => {
  beforeEach(() => {
    mockFormat = undefined;
    mockClock = undefined;
  });
  afterEach(() => jest.restoreAllMocks());

  it('plays Elige entre 4: the first tap answers and the next card follows by itself', async () => {
    mockFormat = 'choose';
    const db = await open(12);
    await screen.findByRole('header', { name: 'Elige la traducción.' }, { timeout: 5000 });
    const first = headword().props.children as string;
    const words = await listAllWords(db);
    const word = words.find((candidate) => shownTerm(candidate) === first)!;

    await fireEvent.press(screen.getByRole('button', { name: shownTranslation(word) }));

    await waitFor(async () => expect(await runAnswers(db)).toHaveLength(1));
    expect((await runAnswers(db))[0]).toMatchObject({
      wordId: word.id,
      correct: true,
      rating: null,
      exerciseType: 'contrarreloj-choose',
    });
    await waitFor(() => expect(headword().props.children).not.toBe(first));
    await screen.unmount();
  });

  it('plays Une las parejas: each matched pair is an answer, and a cleared board brings the next', async () => {
    mockFormat = 'match';
    const db = await open(12);
    await screen.findByText('Une cada palabra con su traducción.', {}, { timeout: 5000 });
    const words = await listAllWords(db);
    // A tile that could be confused with another carries its hint.
    const tile = (word: (typeof words)[number]) => (word.hint === null ? shownTerm(word) : `${shownTerm(word)} (${word.hint})`);
    const onBoard = words.filter((word) => screen.queryAllByRole('button', { name: tile(word) }).length > 0);
    expect(onBoard.length).toBeGreaterThanOrEqual(3);

    for (const word of onBoard) {
      // A word written the same in both languages has two tiles of one name: after the first, the other is not selected.
      await fireEvent.press(screen.getAllByRole('button', { name: tile(word) })[0]!);
      await fireEvent.press(screen.getByRole('button', { name: shownTranslation(word), selected: false }));
    }

    await waitFor(async () => expect(await runAnswers(db)).toHaveLength(onBoard.length));
    expect((await runAnswers(db)).every((event) => event.correct && event.exerciseType === 'contrarreloj-match')).toBe(true);
    await waitFor(() => expect(screen.queryAllByRole('button', { name: tile(onBoard[0]!) })).toHaveLength(0), {
      timeout: 3000,
    });
    await screen.unmount();
  });

  it('moves the Recarga clock with each answer and says by how much', async () => {
    mockClock = 'refill';
    await open(12);
    await playing();
    expect(screen.getByRole('timer', { name: /^Quedan (30|29) segundos$/ })).toBeOnTheScreen();

    await fireEvent.press(yes());

    // Sí o no: a right answer wins 1 second, a wrong one costs 3. The card's seed decides which this was.
    expect(await screen.findByText(/^(\+1|-3)$/)).toBeOnTheScreen();
    await screen.unmount();
  });

  it('stays locked with fewer than 10 taught words', async () => {
    await open(9);
    await fireEvent.press(await screen.findByRole('button', { name: 'Ir a Palabras' }));
    expect(router.dismissTo).toHaveBeenCalledWith('/words');
  });

  it('counts 3, 2, 1 and says ¡Ya! before the first card', async () => {
    await open(12);
    expect(await screen.findByLabelText('3', {}, { timeout: 5000 })).toBeOnTheScreen();
    expect(await screen.findByLabelText('¡Ya!', {}, { timeout: 5000 })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Sí' })).toBeNull();
    await playing();
    await screen.unmount();
  });

  it('says so when an answer could not be stored', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await open(12);
    await playing();
    // After the words are taught, which stores unrated answers too.
    jest.spyOn(reviews, 'saveUnratedAnswer').mockImplementation(async () => {
      throw new Error('disk full');
    });

    await fireEvent.press(yes());

    expect(await screen.findByRole('header', { name: 'No se guardó tu última respuesta' })).toBeOnTheScreen();
    await screen.unmount();
  });

  it('says each card to a screen reader as it appears', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => undefined);
    mockFormat = 'choose';
    await open(12);
    await screen.findByRole('header', { name: 'Elige la traducción.' }, { timeout: 5000 });
    const word = headword().props.children as string;

    expect(announce).toHaveBeenCalledWith(word);
    await screen.unmount();
  });

  it('stores an answer, and a run closed early counts for nothing', async () => {
    const db = await open(12);
    await playing();
    await fireEvent.press(yes());
    await waitFor(async () => expect(await runAnswers(db)).toHaveLength(1));
    const before = await listUnuploadedStudySessions(db, 10);

    await fireEvent.press(screen.getByRole('button', { name: 'Terminar' }));

    expect(await screen.findByText(/Partida sin terminar/)).toBeOnTheScreen();
    expect(await listUnuploadedStudySessions(db, 10)).toEqual(before);
    await screen.unmount();
  });

  it('shows the right translation after a wrong answer, with the buttons doing nothing meanwhile', async () => {
    const db = await open(12);
    await playing();
    // Answer until one is wrong: the cards are planned from a seed the test does not choose.
    for (let card = 1; card <= 12; card += 1) {
      await fireEvent.press(yes());
      await waitFor(async () => expect(await runAnswers(db)).toHaveLength(card));
      if ((await runAnswers(db)).at(-1)!.correct === false) break;
      await waitFor(() => expect(screen.queryByText('Correcto')).toBeNull());
    }
    const answered = (await runAnswers(db)).length;

    expect(screen.getByText(/^La traducción es «.+»$/)).toBeOnTheScreen();
    await fireEvent.press(yes());
    expect(await runAnswers(db)).toHaveLength(answered);
    await screen.unmount();
  });

  it('records a run whose clock ran out, and stores no answer given after it', async () => {
    const db = await open(12);
    await playing();
    await fireEvent.press(yes());
    await waitFor(async () => expect(await runAnswers(db)).toHaveLength(1));
    // The next card, then the minute passes before the timer has had its turn.
    await waitFor(() => expect(screen.queryByText(/Correcto|La traducción es/)).toBeNull());
    const later = Date.now() + 61_000;
    jest.spyOn(Date, 'now').mockReturnValue(later);

    await fireEvent.press(yes());

    expect(await screen.findByRole('button', { name: 'Otra vez' })).toBeOnTheScreen();
    expect(screen.queryByText(/Partida sin terminar/)).toBeNull();
    expect(await runAnswers(db)).toHaveLength(1);
    const runs = (await listUnuploadedStudySessions(db, 10)).filter((session) => session.run !== undefined);
    expect(runs).toHaveLength(1);
    await screen.unmount();
  });
});
