import { renderHook } from '@testing-library/react-native';
import type { GestureResponderEvent } from 'react-native';

import { usePressGate } from './press-gate';

const touch = (timestamp: number) => ({ nativeEvent: { timestamp } }) as unknown as GestureResponderEvent;

describe('usePressGate', () => {
  it('lets the first touch through and drops a second one that came down soon after', async () => {
    const { result } = await renderHook(() => usePressGate(700));
    const first = jest.fn();
    const second = jest.fn();
    result.current(first)(touch(10_000));
    // Handled late (the phone was busy), but it came down 300 ms after the first.
    result.current(second)(touch(10_300));
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
  });

  it('lets a touch through once enough time passed between the two fingers', async () => {
    const { result } = await renderHook(() => usePressGate(700));
    const action = jest.fn();
    result.current(action)(touch(10_000));
    result.current(action)(touch(10_800));
    expect(action).toHaveBeenCalledTimes(2);
  });

  it('does not count a dropped touch as the new reference', async () => {
    const { result } = await renderHook(() => usePressGate(700));
    const action = jest.fn();
    result.current(action)(touch(10_000));
    result.current(action)(touch(10_500));
    result.current(action)(touch(10_750));
    expect(action).toHaveBeenCalledTimes(2);
  });

  it('always lets a press with no touch behind it through', async () => {
    const { result } = await renderHook(() => usePressGate(700));
    const action = jest.fn();
    result.current(action)();
    result.current(action)(undefined);
    result.current(action)(touch(0));
    expect(action).toHaveBeenCalledTimes(3);
  });
});
