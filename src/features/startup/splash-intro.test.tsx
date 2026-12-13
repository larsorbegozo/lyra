import { act, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';

import { duration } from '@/ui/theme';

import { revealApp } from './splash';
import { INTRO_MS, SplashIntro } from './splash-intro';

const mockStartAnimating = jest.fn();
jest.mock('expo-image', () => {
  const { useImperativeHandle } = jest.requireActual('react');
  return {
    Image: ({ ref }: { ref: unknown }) => {
      useImperativeHandle(ref, () => ({ startAnimating: mockStartAnimating }));
      return null;
    },
  };
});

// The splash module remembers that the app was revealed, as it does for the whole life of the app, so these tests are
// one cold start told in order.

const LONG_ENOUGH_MS = duration.fast + INTRO_MS + duration.base + duration.fast;

const cover = () => screen.queryByTestId('splash-intro', { includeHiddenElements: true });

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('SplashIntro', () => {
  it('covers the app until it is revealed', async () => {
    await render(<SplashIntro />);
    await act(() => jest.advanceTimersByTime(LONG_ENOUGH_MS * 4));
    expect(cover()).not.toBeNull();
  });

  it('takes every touch so nothing underneath can be tapped', async () => {
    await render(<SplashIntro />);
    expect(cover()?.props.pointerEvents).toBe('auto');
  });

  it('plays once revealed and then gets out of the way', async () => {
    jest.mocked(SplashScreen.hide).mockClear();
    await render(<SplashIntro />);
    await act(() => revealApp());
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
    await act(() => jest.advanceTimersByTime(duration.fast));
    expect(mockStartAnimating).toHaveBeenCalledTimes(1);
    await act(() => jest.advanceTimersByTime(LONG_ENOUGH_MS));
    expect(cover()).toBeNull();
  });

  it('starts at once when the app was revealed before it mounted', async () => {
    await render(<SplashIntro />);
    await act(() => jest.advanceTimersByTime(LONG_ENOUGH_MS));
    expect(cover()).toBeNull();
  });
});
