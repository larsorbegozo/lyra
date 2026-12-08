import { useEffect, useState } from 'react';

import { useAmbientInView } from '@/ui/ambient-scope';

/** Long enough for the screen to finish loading. */
const SETTLE_MS = 2000;

/**
 * True once the screen has been in view for a moment. A card's ambient animation waits for it, so the frame watchdog
 * judges the animation and not the screen's own loading.
 */
export function useSettledInView(): boolean {
  const inView = useAmbientInView();
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!inView) return;
    const timer = setTimeout(() => setSettled(true), SETTLE_MS);
    return () => {
      clearTimeout(timer);
      setSettled(false);
    };
  }, [inView]);
  return settled;
}
