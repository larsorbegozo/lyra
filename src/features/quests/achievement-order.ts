import type { Achievement } from '@/core/quests';

// The orders Misiones and the achievements screen list achievements in (design/DESIGN.md §14, Misiones). Sorting is
// stable, so ties keep the catalog's order.

const share = ({ progress, target }: Achievement) => progress / target;

/** Newest first. */
export const earnedAchievements = (all: readonly Achievement[]): Achievement[] =>
  all.filter(({ completedOn }) => completedOn !== null).sort((a, b) => (b.completedOn ?? '').localeCompare(a.completedOn ?? ''));

/** The closest to done first. */
export const pendingAchievements = (all: readonly Achievement[]): Achievement[] =>
  all.filter(({ completedOn }) => completedOn === null).sort((a, b) => share(b) - share(a));

/** The ones Misiones shows: the closest to done, and once those run out the latest earned. */
export const closestAchievements = (all: readonly Achievement[], count: number): Achievement[] =>
  [...pendingAchievements(all), ...earnedAchievements(all)].slice(0, count);
