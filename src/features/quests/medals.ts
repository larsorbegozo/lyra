import type { Achievement, AchievementMetric } from '@/core/quests';

// The Logros tab's five medals, one per family (design/DESIGN.md §14, Misiones).

export const FAMILIES = ['sessions', 'streak', 'words', 'answers', 'zones'] as const;
export type Family = (typeof FAMILIES)[number];

export const TIERS = ['bronze', 'silver', 'gold', 'diamond'] as const;
export type Tier = (typeof TIERS)[number];

const FAMILY_OF: Record<AchievementMetric, Family> = {
  sessions: 'sessions',
  streak: 'streak',
  wordsLearned: 'words',
  rightAnswers: 'answers',
  zone1: 'zones',
  zone2: 'zones',
  zone3: 'zones',
};

export interface Medal {
  family: Family;
  /** The highest level earned, or null before the first. */
  tier: Tier | null;
  /** The level being worked on, or null once every level is earned. */
  next: Tier | null;
  /** Towards `next`; the top level's own numbers once every level is earned. */
  progress: number;
  target: number;
}

/** Takes the achievements in the catalog's order: each family's levels, lowest first. */
export const medals = (all: readonly Achievement[]): Medal[] =>
  FAMILIES.map((family) => {
    const levels = all.filter(({ metric }) => FAMILY_OF[metric] === family);
    const earned = levels.reduce((highest, { completedOn }, index) => (completedOn === null ? highest : index), -1);
    const pending = levels.findIndex(({ completedOn }) => completedOn === null);
    const shown = levels[pending] ?? levels[levels.length - 1];
    return {
      family,
      tier: TIERS[earned] ?? null,
      next: TIERS[pending] ?? null,
      progress: shown?.progress ?? 0,
      target: shown?.target ?? 0,
    };
  });
