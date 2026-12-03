import type { Quest } from '@/core/quests';
import { hash } from '@/core/random';

// What Lyra says at the top of Misiones (design/DESIGN.md §14): how today stands, never about one quest.

export type LyraMood = 'notStarted' | 'underWay' | 'oneLeft' | 'allDone';

const VARIANTS = ['a', 'b', 'c'] as const;

export const completedCount = (daily: readonly Quest[]) => daily.filter(({ completedOn }) => completedOn !== null).length;

export function lyraMood(daily: readonly Quest[]): LyraMood {
  const left = daily.length - completedCount(daily);
  if (left === 0) return 'allDone';
  if (left === 1) return 'oneLeft';
  return daily.some(({ progress }) => progress > 0) ? 'underWay' : 'notStarted';
}

/** Which of a mood's lines a local date gets: the same all day, another from day to day. */
export const lyraVariant = (date: string) => VARIANTS[hash(`lyra/${date}`) % VARIANTS.length];
