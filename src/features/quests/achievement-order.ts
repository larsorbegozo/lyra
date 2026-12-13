import type { Achievement } from '@/core/quests';

// The orders the Logros tab lists achievements in (design/DESIGN.md §14, Misiones). Sorting is
// stable, so ties keep the catalog's order.

const share = ({ progress, target }: Achievement) => progress / target;

/** Newest first. */
export const earnedAchievements = (all: readonly Achievement[]): Achievement[] =>
  all.filter(({ completedOn }) => completedOn !== null).sort((a, b) => (b.completedOn ?? '').localeCompare(a.completedOn ?? ''));

/** The closest to done first. */
export const pendingAchievements = (all: readonly Achievement[]): Achievement[] =>
  all.filter(({ completedOn }) => completedOn === null).sort((a, b) => share(b) - share(a));
