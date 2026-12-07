import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { ArrivalWait, useSlidIn } from './arrive';
import { duration } from './theme';

const opensOver = ({ children }: { children: ReactNode }) => <ArrivalWait value={duration.slow}>{children}</ArrivalWait>;

describe('useSlidIn', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('waits for the slide of a screen that opens over another', async () => {
    const { result, unmount } = await renderHook(() => useSlidIn(), { wrapper: opensOver });
    expect(result.current).toBe(false);
    await act(() => jest.advanceTimersByTimeAsync(duration.screenSlide));
    expect(result.current).toBe(true);
    await unmount();
  });

  it('has nothing to wait for anywhere else', async () => {
    const { result, unmount } = await renderHook(() => useSlidIn());
    expect(result.current).toBe(true);
    await unmount();
  });
});
