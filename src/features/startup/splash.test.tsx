import { renderHook } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';

import { SPLASH_LIMIT_MS, useRevealApp, useSplashLimit } from './splash';

const hide = jest.mocked(SplashScreen.hide);
const FRAME_MS = 16;

beforeEach(() => {
  jest.useFakeTimers();
  hide.mockClear();
});
afterEach(() => jest.useRealTimers());

describe('useSplashLimit', () => {
  it('hides the splash at the limit when no screen says it is ready', async () => {
    await renderHook(() => useSplashLimit(true));
    jest.advanceTimersByTime(SPLASH_LIMIT_MS - 1);
    expect(hide).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(hide).toHaveBeenCalledTimes(1);
  });

  it('does not count before it starts', async () => {
    await renderHook(() => useSplashLimit(false));
    jest.advanceTimersByTime(SPLASH_LIMIT_MS * 2);
    expect(hide).not.toHaveBeenCalled();
  });
});

describe('useRevealApp', () => {
  it('keeps the splash until the screen is ready, then waits for it to be drawn', async () => {
    const { rerender } = await renderHook((ready: boolean) => useRevealApp(ready), { initialProps: false });
    jest.advanceTimersByTime(FRAME_MS * 3);
    expect(hide).not.toHaveBeenCalled();

    await rerender(true);
    expect(hide).not.toHaveBeenCalled();
    jest.advanceTimersByTime(FRAME_MS * 3);
    expect(hide).toHaveBeenCalledTimes(1);
  });
});
