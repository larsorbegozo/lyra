import type { Loaded } from '@/features/data-loading/use-focus-load';

import { sessionCounts } from './session-counts';
import type { SessionCount } from './session-counts';
import type { NextSession } from './use-next-session';
import type { Returning } from './returning-reviews';
import type { Today } from './use-today';

/** What kind of day Home is showing (design/DESIGN.md §14, the card through the day). */
export type HomeDay =
  | { kind: 'loading' }
  | { kind: 'failed' }
  /** Nothing due: the next session would be empty. */
  | { kind: 'clear'; returning: Returning | null }
  /** The daily goal is reached and something is still due. */
  | { kind: 'reached'; first: SessionCount }
  /** Something is due and the goal is not reached. */
  | { kind: 'due'; first: SessionCount; rest: SessionCount[] };

/** The first state that holds. Loading until both are read; a day whose goal cannot be read counts as not reached. */
export function homeDay(next: Loaded<NextSession>, today: Loaded<Today>): HomeDay {
  if (next.status === 'loading' || today.status === 'loading') return { kind: 'loading' };
  if (next.status === 'failed') return { kind: 'failed' };
  const [first, ...rest] = sessionCounts(next.data);
  if (first === undefined) return { kind: 'clear', returning: next.data.returning };
  const reached = today.status === 'ready' && today.data.answered >= today.data.goal;
  return reached ? { kind: 'reached', first } : { kind: 'due', first, rest };
}
