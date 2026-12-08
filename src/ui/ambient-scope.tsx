import { useIsFocused } from 'expo-router';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';
import { useAnimatedReaction, useSharedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

/** The first wait before trying again after a slow second, and the longest one. */
const RETRY_FIRST_MS = 4000;
const RETRY_LONGEST_MS = 30000;

interface Ambient {
  /** One frame-time watchdog flag for the screen: once any ambient animation trips it, all of them stop. */
  stopped: SharedValue<boolean>;
  /** Whether the screen is the one in view, with the app in front. */
  inView: boolean;
}

const AmbientContext = createContext<Ambient | null>(null);

/**
 * The ambient animations of one screen (design/DESIGN.md §6, §14 Home): inside it they pause while the screen is not in
 * view and stop together when the phone cannot keep up. Outside one, each animation looks after itself.
 *
 * With `retries` they try again after a pause, twice as long each time: for a screen whose slow second is more likely a
 * passing hitch than the animation's own cost.
 */
export function AmbientScope({ retries = false, children }: { retries?: boolean; children: ReactNode }) {
  const stopped = useSharedValue(false);
  useRetry(stopped, retries);
  const focused = useIsFocused();
  const appActive = useAppActive();
  const inView = focused && appActive;
  const value = useMemo(() => ({ stopped, inView }), [stopped, inView]);
  return <AmbientContext.Provider value={value}>{children}</AmbientContext.Provider>;
}

export const useAmbientScope = () => useContext(AmbientContext);

/** Whether ambient animation may run here: always, unless an `AmbientScope` says its screen is not in view. */
export const useAmbientInView = () => useContext(AmbientContext)?.inView ?? true;

function useRetry(stopped: SharedValue<boolean>, retries: boolean) {
  const [slowSeconds, setSlowSeconds] = useState(0);
  const countOne = () => setSlowSeconds((count) => count + 1);
  useAnimatedReaction(
    () => stopped.value,
    (isStopped, was) => {
      if (retries && isStopped && !was) scheduleOnRN(countOne);
    },
  );
  useEffect(() => {
    if (slowSeconds === 0) return;
    const wait = Math.min(RETRY_FIRST_MS * 2 ** (slowSeconds - 1), RETRY_LONGEST_MS);
    const timer = setTimeout(() => stopped.set(false), wait);
    return () => clearTimeout(timer);
  }, [slowSeconds, stopped]);
}

/** False while the app is in the background (or, on iOS, behind a system overlay). */
function useAppActive(): boolean {
  const [active, setActive] = useState(() => AppState.currentState !== 'background');
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => setActive(state === 'active'));
    return () => subscription.remove();
  }, []);
  return active;
}
