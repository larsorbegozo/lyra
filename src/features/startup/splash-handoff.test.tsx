import { act, render, renderHook, screen } from '@testing-library/react-native';
import * as SplashScreen from 'expo-splash-screen';

import { duration } from '@/ui/theme';

import { homeMascotShown, revealApp, setLandingSpot, useAwaitingLanding } from './splash';
import { SplashHandoff } from './splash-handoff';

// The splash module remembers that the app was revealed, as it does for the whole life of the app, so these tests are
// one cold start told in order.

const LONG_ENOUGH_MS = duration.fast + duration.splashFlight + duration.base + duration.fast;

const cover = () => screen.queryByTestId('splash-handoff', { includeHiddenElements: true });

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('SplashHandoff', () => {
  it('covers the app until it is revealed, with Home’s own head waiting unseen', async () => {
    const measure = jest.fn();
    setLandingSpot(measure);
    await render(<SplashHandoff />);
    await act(() => jest.advanceTimersByTime(LONG_ENOUGH_MS * 4));
    expect(cover()).not.toBeNull();
    expect(homeMascotShown.get()).toBe(0);
    expect((await renderHook(useAwaitingLanding)).result.current).toBe(true);
    expect(measure).not.toHaveBeenCalled();
  });

  it('asks Home where its head is once revealed, and fades away when there is nowhere to land', async () => {
    const measure = jest.fn((found: (square: null) => void) => found(null));
    setLandingSpot(measure);
    jest.mocked(SplashScreen.hide).mockClear();
    await render(<SplashHandoff />);
    await act(() => revealApp());
    expect(SplashScreen.hide).toHaveBeenCalledTimes(1);
    expect(measure).toHaveBeenCalledTimes(1);
    expect(homeMascotShown.get()).toBe(1);
    expect((await renderHook(useAwaitingLanding)).result.current).toBe(false);
    await act(() => jest.advanceTimersByTime(LONG_ENOUGH_MS));
    expect(cover()).toBeNull();
  });

  it('starts at once when the app was revealed before it mounted', async () => {
    setLandingSpot(null);
    await render(<SplashHandoff />);
    await act(() => jest.advanceTimersByTime(LONG_ENOUGH_MS));
    expect(cover()).toBeNull();
  });
});
