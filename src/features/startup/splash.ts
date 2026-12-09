import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useSyncExternalStore } from 'react';

import { duration } from '@/ui/theme';

/** The longest the splash stays after the fonts are ready, so a slow or stuck start is never hidden behind it. */
export const SPLASH_LIMIT_MS = 3000;

/** The native splash fades out over this long; `SplashIntro`, under it, holds still until it has gone. */
export const NATIVE_FADE_MS = duration.fast;

type Listener = () => void;
const listeners = new Set<Listener>();
let revealed = false;

/** Keeps the native splash up past the first render. Call it outside any component, or it runs too late. */
export function holdSplash(): void {
  SplashScreen.setOptions({ duration: NATIVE_FADE_MS, fade: true });
  SplashScreen.preventAutoHideAsync().catch((error: unknown) => console.error('The splash could not be held.', error));
}

/**
 * Lets the splash go: the native one fades into `SplashIntro`, on the same violet, and that one then clears
 * the way to the app. Hiding twice does nothing, and the intro starts only once.
 */
export function revealApp(): void {
  SplashScreen.hide();
  if (revealed) return;
  revealed = true;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Whether the splash has been let go, which happens once in the life of the app. */
export function useAppRevealed(): boolean {
  return useSyncExternalStore(subscribe, () => revealed);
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
