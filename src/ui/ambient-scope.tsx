import { useIsFocused } from 'expo-router';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AppState } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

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
 */
export function AmbientScope({ children }: { children: ReactNode }) {
  const stopped = useSharedValue(false);
  const focused = useIsFocused();
  const appActive = useAppActive();
  const inView = focused && appActive;
  const value = useMemo(() => ({ stopped, inView }), [stopped, inView]);
  return <AmbientContext.Provider value={value}>{children}</AmbientContext.Provider>;
}

export const useAmbientScope = () => useContext(AmbientContext);

/**
 * Whether ambient animation may run here: with the app in front and, inside an `AmbientScope`, its screen in view. A loop
 * depends on this to start again when the learner comes back, since backgrounding can leave it dead.
 */
export function useAmbientInView(): boolean {
  const appActive = useAppActive();
  return useContext(AmbientContext)?.inView ?? appActive;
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
