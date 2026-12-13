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

describe('lyra-splash.webp', () => {
  it('lasts as long as the splash waits for it', () => {
    // Typed by hand, as in tooling: the app's code has no Node types.
    const { readFileSync } = jest.requireActual('node:fs') as {
      readFileSync: (path: string) => {
        length: number;
        toString: (encoding: 'ascii', start: number, end: number) => string;
        readUInt32LE: (offset: number) => number;
        readUIntLE: (offset: number, bytes: number) => number;
      };
    };
    const file = readFileSync('assets/images/lyra-splash.webp');
    let total = 0;
    // A WebP is a 12-byte header and then chunks; each ANMF chunk is a frame, with its duration 12 bytes into its data.
    for (let at = 12; at < file.length; at += 8 + file.readUInt32LE(at + 4) + (file.readUInt32LE(at + 4) % 2)) {
      if (file.toString('ascii', at, at + 4) === 'ANMF') total += file.readUIntLE(at + 20, 3);
    }
    expect(total).toBe(INTRO_MS);
  });
});
