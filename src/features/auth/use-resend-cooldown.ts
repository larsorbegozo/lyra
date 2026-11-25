import { useEffect, useState } from 'react';

/** Supabase lets one address ask for a code once every 60 seconds. */
export const RESEND_SECONDS = 60;

/** Counts down the seconds until another code may be asked for. `start` begins a new countdown. */
export function useResendCooldown(): { secondsLeft: number; start: () => void } {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until <= Date.now()) return;
    const timer = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= until) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  return {
    secondsLeft: Math.max(0, Math.ceil((until - now) / 1000)),
    start: () => {
      const current = Date.now();
      setNow(current);
      setUntil(current + RESEND_SECONDS * 1000);
    },
  };
}
