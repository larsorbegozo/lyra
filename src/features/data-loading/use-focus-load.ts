import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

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
          if (active) setLoaded({ status: 'ready', data });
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
