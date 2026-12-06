import { act, renderHook } from '@testing-library/react-native';

import { duration } from '@/ui/theme';

import { aftermathOf, useSessionAftermath } from './use-session-aftermath';
import type { DayProgress } from './use-session-aftermath';

describe('aftermathOf', () => {
  it('says nothing before a first read, or when no answer was added', () => {
    expect(aftermathOf(null, { answered: 5, finished: 1 })).toBeNull();
    expect(aftermathOf({ answered: 5, finished: 1 }, null)).toBeNull();
    expect(aftermathOf({ answered: 5, finished: 1 }, { answered: 5, finished: 1 })).toBeNull();
  });

  it('is finished when answers and finished sessions both went up', () => {
    expect(aftermathOf({ answered: 5, finished: 1 }, { answered: 12, finished: 2 })).toBe('finished');
    expect(aftermathOf({ answered: 0, finished: 0 }, { answered: 8, finished: 1 })).toBe('finished');
  });

  it('is exited when answers went up and no session finished', () => {
    expect(aftermathOf({ answered: 5, finished: 1 }, { answered: 7, finished: 1 })).toBe('exited');
    expect(aftermathOf({ answered: 0, finished: 0 }, { answered: 3, finished: 0 })).toBe('exited');
  });

  it('ignores a finished session that added no rated answer (practice and timed runs)', () => {
    expect(aftermathOf({ answered: 5, finished: 1 }, { answered: 5, finished: 2 })).toBeNull();
  });
});

describe('useSessionAftermath', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const setup = () =>
    renderHook(({ p }: { p: DayProgress | null }) => useSessionAftermath(p), { initialProps: { p: null as DayProgress | null } });

  it('does not react to the first read, celebrates a finished session for ten seconds, then stops', async () => {
    const { result, rerender } = await setup();
    await rerender({ p: { answered: 20, finished: 1 } });
    expect(result.current.aftermath).toBeNull();

    await rerender({ p: { answered: 28, finished: 2 } });
    expect(result.current).toEqual({ aftermath: 'finished', cycle: 1 });

    await act(async () => {
      jest.advanceTimersByTime(duration.lyraCelebrates - 1);
    });
    expect(result.current.aftermath).toBe('finished');
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toEqual({ aftermath: null, cycle: 1 });
  });

  it('is sad about a session left early for as long as lyraSad, and a later finished one replaces it', async () => {
    const { result, rerender } = await setup();
    await rerender({ p: { answered: 0, finished: 0 } });
    await rerender({ p: { answered: 3, finished: 0 } });
    expect(result.current).toEqual({ aftermath: 'exited', cycle: 1 });

    await act(async () => {
      jest.advanceTimersByTime(duration.lyraSad);
    });
    expect(result.current).toEqual({ aftermath: null, cycle: 1 });

    await rerender({ p: { answered: 10, finished: 0 } });
    expect(result.current).toEqual({ aftermath: 'exited', cycle: 2 });
    await rerender({ p: { answered: 20, finished: 1 } });
    expect(result.current).toEqual({ aftermath: 'finished', cycle: 3 });
    await act(async () => {
      jest.advanceTimersByTime(duration.lyraCelebrates);
    });
    expect(result.current.aftermath).toBeNull();
  });

  it('stays quiet when a session is left before its first answer', async () => {
    const { result, rerender } = await setup();
    await rerender({ p: { answered: 4, finished: 1 } });
    await rerender({ p: { answered: 4, finished: 1 } });
    expect(result.current).toEqual({ aftermath: null, cycle: 0 });
  });
});
