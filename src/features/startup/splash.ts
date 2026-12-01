import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

/** The longest the splash stays after the fonts are ready, so a slow or stuck start is never hidden behind it. */
export const SPLASH_LIMIT_MS = 3000;

/** Keeps the native splash up past the first render. Call it outside any component, or it runs too late. */
export function holdSplash(): void {
  SplashScreen.preventAutoHideAsync().catch((error: unknown) => console.error('The splash could not be held.', error));
}

/** Hides the splash `SPLASH_LIMIT_MS` after `started`, whether or not a screen said it was ready. */
export function useSplashLimit(started: boolean): void {
  useEffect(() => {
    if (!started) return;
    const limit = setTimeout(() => SplashScreen.hide(), SPLASH_LIMIT_MS);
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
      frame = requestAnimationFrame(() => SplashScreen.hide());
    });
    return () => cancelAnimationFrame(frame);
  }, [ready]);
}
