import { act, render, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';

import { duration } from '@/ui/theme';

import { revealApp } from './splash';
import { INTRO_MS, introSide, SplashIntro } from './splash-intro';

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
    await act(() => jest.advanceTimersByTime(LONG_ENOUGH_MS));
    expect(cover()).toBeNull();
  });

  it('starts at once when the app was revealed before it mounted', async () => {
    await render(<SplashIntro />);
    await act(() => jest.advanceTimersByTime(LONG_ENOUGH_MS));
    expect(cover()).toBeNull();
  });
});

describe('introSide', () => {
  it('is 432dp on a screen wide and tall enough', () => {
    expect(introSide(700, 956)).toBe(432);
  });

  it('leaves a margin on a narrower phone, so her Z\'s are not near the edge', () => {
    expect(introSide(360, 800)).toBeCloseTo(234);
  });

  it('shrinks with the height when the phone is turned on its side', () => {
    expect(introSide(800, 360)).toBeCloseTo(234);
  });
});

describe('importing the splash module', () => {
  it('does not touch Skia, which the server export does not have', () => {
    const { Skia } = jest.requireMock('@shopify/react-native-skia');
    const make = jest.spyOn(Skia.Skottie, 'Make');
    jest.isolateModules(() => {
      jest.requireActual('./splash-intro');
    });
    expect(make).not.toHaveBeenCalled();
    make.mockRestore();
  });
});
