import { act, renderHook, waitFor } from '@testing-library/react-native';

import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords } from '@/data/word-repository';
import { duration } from '@/ui/theme';

import { formatOf } from './formats';
import { databaseWithTaughtWords } from './test-taught';
import { useTimedRun } from './use-timed-run';

jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(), useAudioPlayerStatus: jest.fn(), createAudioPlayer: () => ({ seekTo: () => Promise.resolve(), play: jest.fn() }) }));
jest.mock('expo-haptics', () => ({
  impactAsync: jest.fn(() => Promise.resolve()),
  notificationAsync: jest.fn(() => Promise.resolve()),
  ImpactFeedbackStyle: { Light: 'light', Medium: 'medium' },
  NotificationFeedbackType: { Success: 'success' },
}));

jest.setTimeout(30_000);

describe('useTimedRun on the Recarga clock', () => {
  let db: SqlDatabase;
  beforeEach(async () => {
    db = await databaseWithTaughtWords(12);
  });
  afterEach(() => jest.restoreAllMocks());

  it('gives a wrong answer that empties the clock its pause before the results', async () => {
    const hook = await renderHook(() => useTimedRun(db, formatOf(undefined), 'refill'));
    await waitFor(() => expect(hook.result.current.phase.kind).toBe('playing'), { timeout: 5000 });
    const [word] = await listAllWords(db);
    const wrong = { wordId: word!.id, correct: false, hintsUsed: 0, responseTimeMs: 100 };
    const phase = hook.result.current.phase;
    if (phase.kind !== 'playing') throw new Error('The run did not start.');

    // One second left, and a wrong answer costs 3: the clock empties.
    const now = phase.endsAtMs - 1000;
    jest.spyOn(Date, 'now').mockReturnValue(now);
    await act(async () => hook.result.current.answer(wrong));

    // The card is still on screen, so its right translation can be read.
    await act(async () => new Promise((resolve) => setTimeout(resolve, 100)));
    expect(hook.result.current.phase.kind).toBe('playing');

    // After the pause the card asks for the next one, and the run ends instead of showing it.
    jest.spyOn(Date, 'now').mockReturnValue(now + duration.answerWrong);
    await act(async () => hook.result.current.next());
    await waitFor(() => expect(hook.result.current.phase.kind).toBe('results'));
    await hook.unmount();
  });
});
