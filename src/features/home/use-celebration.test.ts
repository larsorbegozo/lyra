import { act, renderHook } from '@testing-library/react-native';

import { duration } from '@/ui/theme';

import { answeredMore, useCelebration } from './use-celebration';

describe('answeredMore', () => {
  it('is only true when a count already read goes up', () => {
    expect(answeredMore(null, 5)).toBe(false);
    expect(answeredMore(5, null)).toBe(false);
    expect(answeredMore(5, 5)).toBe(false);
    expect(answeredMore(5, 12)).toBe(true);
  });
});

describe('useCelebration', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('does not celebrate the first count, celebrates a rise for ten seconds, then stops', async () => {
    const { result, rerender } = await renderHook(({ n }: { n: number | null }) => useCelebration(n), {
      initialProps: { n: null as number | null },
    });
    await rerender({ n: 20 });
    expect(result.current.celebrating).toBe(false);

    await rerender({ n: 28 });
    expect(result.current).toEqual({ celebrating: true, cycle: 1 });

    await act(async () => {
      jest.advanceTimersByTime(duration.lyraCelebrates - 1);
    });
    expect(result.current.celebrating).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current).toEqual({ celebrating: false, cycle: 1 });
  });
});
