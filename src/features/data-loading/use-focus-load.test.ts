import { renderHook, waitFor } from '@testing-library/react-native';

import { notifySyncFinished } from '@/features/sync/syncer';

import { useFocusLoad } from './use-focus-load';

jest.mock('expo-router', () => {
  const { useEffect } = jest.requireActual<typeof import('react')>('react');
  return { useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]) };
});

describe('useFocusLoad', () => {
  it('is loading until the data arrives, then ready', async () => {
    let finish: (value: number) => void = () => undefined;
    const load = jest.fn(() => new Promise<number>((resolve) => (finish = resolve)));
    const { result } = await renderHook(() => useFocusLoad(load, 'The number'));
    expect(result.current).toEqual({ status: 'loading' });
    finish(42);
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 42 }));
  });

  it('shows a failure and logs it once, instead of throwing', async () => {
    const error = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const load = jest.fn().mockRejectedValue(new Error('disk full'));
    const { result } = await renderHook(() => useFocusLoad(load, 'The number'));
    await waitFor(() => expect(result.current).toEqual({ status: 'failed' }));
    expect(error).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith('The number could not be loaded.', expect.any(Error));
    error.mockRestore();
  });

  it('loads again when the loader changes', async () => {
    let load = jest.fn().mockResolvedValue('a');
    const { result, rerender } = await renderHook(() => useFocusLoad(load, 'The letter'));
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 'a' }));
    load = jest.fn().mockResolvedValue('b');
    await rerender({});
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 'b' }));
  });

  it('keeps the very same state when it loads again and nothing changed, so the screen does not re-render', async () => {
    let load = jest.fn().mockResolvedValue({ words: ['a', 'b'] });
    const { result, rerender } = await renderHook(() => useFocusLoad(load, 'The words'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    const first = result.current;
    load = jest.fn().mockResolvedValue({ words: ['a', 'b'] });
    await rerender({});
    await waitFor(() => expect(load).toHaveBeenCalled());
    expect(result.current).toBe(first);
  });

  it('sees a change inside a Map, which plain JSON would not', async () => {
    let load = jest.fn().mockResolvedValue({ days: new Map([['2026-01-01', 1]]) });
    const { result, rerender } = await renderHook(() => useFocusLoad(load, 'The days'));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    load = jest.fn().mockResolvedValue({ days: new Map([['2026-01-01', 2]]) });
    await rerender({});
    await waitFor(() =>
      expect(result.current).toEqual({ status: 'ready', data: { days: new Map([['2026-01-01', 2]]) } }),
    );
  });

  it('reads again when a sync ends while the screen is in view, and shows what it brought', async () => {
    let stored = 'old';
    const load = jest.fn(async () => stored);
    const { result } = await renderHook(() => useFocusLoad(load, 'The profile'));
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 'old' }));
    stored = 'restored';
    notifySyncFinished();
    await waitFor(() => expect(result.current).toEqual({ status: 'ready', data: 'restored' }));
  });

  it('stops listening for syncs once the screen is gone', async () => {
    const load = jest.fn().mockResolvedValue('a');
    const { unmount } = await renderHook(() => useFocusLoad(load, 'The letter'));
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    await unmount();
    notifySyncFinished();
    expect(load).toHaveBeenCalledTimes(1);
  });
});
