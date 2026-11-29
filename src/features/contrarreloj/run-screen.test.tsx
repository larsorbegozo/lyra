import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import { listReviewEvents } from '@/data/review-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { listUnuploadedStudySessions } from '@/data/study-session-repository';
import { useDatabase } from '@/features/startup/database-provider';
import { renderThemed } from '@/ui/render-themed';

import { ContrarrelojRunScreen } from './run-screen';
import { databaseWithTaughtWords } from './test-taught';

jest.mock('@/features/startup/database-provider', () => ({ useDatabase: jest.fn() }));
jest.mock('expo-audio', () => ({ createAudioPlayer: () => ({ seekTo: () => Promise.resolve(), play: jest.fn() }) }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn() }, Stack: { Screen: () => null }, useIsFocused: () => true }));

jest.setTimeout(30_000);

async function open(taught: number): Promise<SqlDatabase> {
  const db = await databaseWithTaughtWords(taught);
  jest.mocked(useDatabase).mockReturnValue({ db, startupMs: 1 });
  await renderThemed(<ContrarrelojRunScreen />);
  return db;
}

const runAnswers = async (db: SqlDatabase) => (await listReviewEvents(db)).filter((event) => event.runId !== undefined);
const yes = () => screen.getByRole('button', { name: 'Sí' });

/** Waits out the start count. */
const playing = () => screen.findByRole('button', { name: 'Sí' }, { timeout: 5000 });

describe('ContrarrelojRunScreen', () => {
  afterEach(() => jest.restoreAllMocks());

  it('stays locked with fewer than 10 taught words', async () => {
    await open(9);
    expect(await screen.findByText('Aprende 10 palabras para jugar.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Volver' }));
    expect(router.back).toHaveBeenCalled();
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
