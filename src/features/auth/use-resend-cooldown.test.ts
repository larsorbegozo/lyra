import { act, renderHook } from '@testing-library/react-native';

import { RESEND_SECONDS, useResendCooldown } from './use-resend-cooldown';

describe('useResendCooldown', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('may be used at once, then waits and counts down after a code is sent', async () => {
    const { result } = await renderHook(() => useResendCooldown());
    expect(result.current.secondsLeft).toBe(0);
    await act(() => result.current.start());
    expect(result.current.secondsLeft).toBe(RESEND_SECONDS);
    await act(() => jest.advanceTimersByTime(10_000));
    expect(result.current.secondsLeft).toBe(RESEND_SECONDS - 10);
    await act(() => jest.advanceTimersByTime(RESEND_SECONDS * 1000));
    expect(result.current.secondsLeft).toBe(0);
  });
});
