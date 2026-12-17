import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';
import type { AppStateStatus } from 'react-native';

import { useFrameWatchdog } from './use-frame-watchdog';

type Frame = { timeSincePreviousFrame: number | null };
let mockFrame: (frame: Frame) => void = () => {};
jest.mock('react-native-reanimated', () => ({
  ...jest.requireActual<object>('react-native-reanimated'),
  useFrameCallback: (callback: (frame: Frame) => void) => {
    mockFrame = callback;
  },
}));

function play(ms: number, frameMs: number) {
  for (let t = 0; t < ms; t += frameMs) mockFrame({ timeSincePreviousFrame: frameMs });
}

it('lets an animation that stopped for good move again after the app comes back', async () => {
  const listeners: ((state: AppStateStatus) => void)[] = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    listeners.push(listener as (state: AppStateStatus) => void);
    return { remove: () => {} } as ReturnType<typeof AppState.addEventListener>;
  });
  const { result, unmount } = await renderHook(() => useFrameWatchdog(true));

  play(30_000, 40);
  expect(result.current.get()).toBe(true);

  await act(() => listeners.forEach((listener) => listener('background')));
  await act(() => listeners.forEach((listener) => listener('active')));

  expect(result.current.get()).toBe(false);
  play(1000, 16);
  expect(result.current.get()).toBe(false);
  await unmount();
});
