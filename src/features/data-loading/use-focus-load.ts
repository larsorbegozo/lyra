import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { onSyncFinished } from '@/features/sync/syncer';

/** JSON drops a Map's contents (it writes `{}`), so maps are compared by their entries. */
const asJson = (data: unknown): string =>
  JSON.stringify(data, (_key, value: unknown) => (value instanceof Map ? [...value] : value));
const sameData = (a: unknown, b: unknown): boolean => asJson(a) === asJson(b);

export type Loaded<T> = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; data: T };

/**
 * Loads what a screen shows from storage, and again every time the screen comes into focus, so it is right after a
 * session or an edit elsewhere, and when a sync ends while it is in view. A failure is logged once and shown as `failed`,
 * never thrown into the render. `load` must be stable (wrap it in `useCallback`), or the screen would reload on every render.
 */
export function useFocusLoad<T>(load: () => Promise<T>, what: string): Loaded<T> {
  return useReloadableFocusLoad(load, what)[0];
}

/** Long enough for the app to have opened, so loading ahead does not slow its start. */
export const AHEAD_AFTER_MS = 1500;

/**
 * `useFocusLoad` for a tab, which is mounted as the app opens but not yet in view: it also loads shortly afterwards, so
 * the first visit finds the screen drawn. Only for a load that remembers nothing as seen. `load` must be stable.
 */
export function useTabLoad<T>(load: () => Promise<T>, what: string): Loaded<T> {
  const [loaded, reload] = useReloadableFocusLoad(load, what);
  useEffect(() => {
    const timer = setTimeout(() => void reload(), AHEAD_AFTER_MS);
    return () => clearTimeout(timer);
  }, [reload]);
  return loaded;
}

/** `useFocusLoad` for a screen that also changes what it shows: the second value reads it again. */
export function useReloadableFocusLoad<T>(load: () => Promise<T>, what: string): [Loaded<T>, () => Promise<void>] {
  const [loaded, setLoaded] = useState<Loaded<T>>({ status: 'loading' });

  /** Loads and shows the result, unless it is no longer wanted by the time it arrives. */
  const read = useCallback(
    (wanted: () => boolean) =>
      load().then(
        (data) => {
          // Coming back to a screen whose data did not change must not re-render it, least of all during the transition.
          if (wanted())
            setLoaded((now) => (now.status === 'ready' && sameData(now.data, data) ? now : { status: 'ready', data }));
        },
        (error: unknown) => {
          console.error(`${what} could not be loaded.`, error);
          if (wanted()) setLoaded({ status: 'failed' });
        },
      ),
    [load, what],
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      void read(() => active);
      // A sync that ends while the screen is in view can have brought what it shows (a restored profile, answers).
      const stopListening = onSyncFinished(() => void read(() => active));
      return () => {
        active = false;
        stopListening();
      };
    }, [read]),
  );

  const reload = useCallback(() => read(() => true), [read]);

  return [loaded, reload];
}
