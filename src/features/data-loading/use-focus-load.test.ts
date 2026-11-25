import { renderHook, waitFor } from '@testing-library/react-native';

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
});
