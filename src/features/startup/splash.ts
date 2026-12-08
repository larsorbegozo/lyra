import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useSyncExternalStore } from 'react';
import { makeMutable } from 'react-native-reanimated';

import { duration } from '@/ui/theme';

/** The longest the splash stays after the fonts are ready, so a slow or stuck start is never hidden behind it. */
export const SPLASH_LIMIT_MS = 3000;

/** The native splash fades out over this long; `SplashHandoff`, the copy under it, stays still until it has gone. */
export const NATIVE_FADE_MS = duration.fast;

/** A square in window coordinates, in dp. */
export interface WindowSquare {
  x: number;
  y: number;
  size: number;
}

type Listener = () => void;
const listeners = new Set<Listener>();
let revealed = false;
let landingSpot: ((found: (square: WindowSquare | null) => void) => void) | null = null;

/**
 * How visible Lyra's head on Home is. The splash's copy of her head flies to it and hands over (`SplashHandoff`), so until
 * then the real one waits unseen; everywhere else it is 1.
 */
export const homeMascotShown = makeMutable(1);

const landingListeners = new Set<Listener>();
let awaitingLanding = false;

/** The splash's copy of her head is on its way: Home keeps her at rest, unseen, until it lands. */
export function awaitLanding(): void {
  awaitingLanding = true;
  landingListeners.forEach((listener) => listener());
}

/** The splash's copy of her head has landed (or faded): Home's Lyra may take her pose. */
export function finishLanding(): void {
  if (!awaitingLanding) return;
  awaitingLanding = false;
  landingListeners.forEach((listener) => listener());
}

function onLandingChange(listener: Listener) {
  landingListeners.add(listener);
  return () => {
    landingListeners.delete(listener);
  };
}

/** Whether Home's Lyra is still waiting for the splash's copy of her head to land on her. */
export function useAwaitingLanding(): boolean {
  return useSyncExternalStore(onLandingChange, () => awaitingLanding);
}

/** Keeps the native splash up past the first render. Call it outside any component, or it runs too late. */
export function holdSplash(): void {
  SplashScreen.setOptions({ duration: NATIVE_FADE_MS, fade: true });
  SplashScreen.preventAutoHideAsync().catch((error: unknown) => console.error('The splash could not be held.', error));
}

/**
 * Lets the splash go: the native one disappears over `SplashHandoff`, which looks the same, and that one then clears
 * the way to the app. Hiding twice does nothing, and the handoff starts only once.
 */
export function revealApp(): void {
  SplashScreen.hide();
  if (revealed) return;
  revealed = true;
  listeners.forEach((listener) => listener());
}

export function isAppRevealed(): boolean {
  return revealed;
}

export function onAppRevealed(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Home says where her head is, as a function that measures it when asked: the splash asks at the moment it lets go,
 * so what moved in between does not matter. `null` when Home goes away.
 */
export function setLandingSpot(measure: typeof landingSpot): void {
  landingSpot = measure;
}

export function findLandingSpot(found: (square: WindowSquare | null) => void): void {
  if (landingSpot === null) found(null);
  else landingSpot(found);
}

/** Lets the splash go `SPLASH_LIMIT_MS` after `started`, whether or not a screen said it was ready. */
export function useSplashLimit(started: boolean): void {
  useEffect(() => {
    if (!started) return;
    const limit = setTimeout(revealApp, SPLASH_LIMIT_MS);
    return () => clearTimeout(limit);
  }, [started]);
}

/**
 * The first screen of a cold start says here that it is complete (design/DESIGN.md §14, Start-up), and the splash gives
 * way to it. It waits two frames, so what was just rendered is laid out and drawn (Skia draws only once it knows its
 * size). After the first time there is no splash and this does nothing.
 */
export function useRevealApp(ready: boolean): void {
  useEffect(() => {
    if (!ready) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(revealApp);
    });
    return () => cancelAnimationFrame(frame);
  }, [ready]);
}
