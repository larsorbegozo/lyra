import { act, renderHook } from '@testing-library/react-native';

import { AHEAD_AFTER_MS, useTabLoad } from './use-focus-load';

// A tab not yet visited: it never comes into focus.
jest.mock('expo-router', () => ({ useFocusEffect: () => {} }));

describe('useTabLoad', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('loads a tab that has not been visited, shortly after it mounts', async () => {
    const load = jest.fn(() => Promise.resolve('words'));
    const { result, unmount } = await renderHook(() => useTabLoad(load, 'The words'));
    expect(load).not.toHaveBeenCalled();
    await act(() => jest.advanceTimersByTimeAsync(AHEAD_AFTER_MS));
    expect(result.current).toEqual({ status: 'ready', data: 'words' });
    await unmount();
  });
});
