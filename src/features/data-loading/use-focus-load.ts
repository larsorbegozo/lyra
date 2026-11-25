import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

const sameData = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

export type Loaded<T> = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; data: T };

/**
 * Loads what a screen shows from storage, and again every time the screen comes into focus, so it is right after a
 * session or an edit elsewhere. A failure is logged once and shown as `failed`, never thrown into the render.
 * `load` must be stable (wrap it in `useCallback`), or the screen would reload on every render.
 */
export function useFocusLoad<T>(load: () => Promise<T>, what: string): Loaded<T> {
  const [loaded, setLoaded] = useState<Loaded<T>>({ status: 'loading' });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      load().then(
        (data) => {
          // Coming back to a screen whose data did not change must not re-render it, least of all during the transition.
          if (active)
            setLoaded((now) => (now.status === 'ready' && sameData(now.data, data) ? now : { status: 'ready', data }));
        },
        (error: unknown) => {
          console.error(`${what} could not be loaded.`, error);
          if (active) setLoaded({ status: 'failed' });
        },
      );
      return () => {
        active = false;
      };
    }, [load, what]),
  );

  return loaded;
}
