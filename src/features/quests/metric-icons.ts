import type { AchievementMetric } from '@/core/quests';
import type { IconName } from '@/ui/icon';

/** The icon of each medal's metric, all ones the app already draws (design/DESIGN.md §14, Misiones). */
export const METRIC_ICONS: Record<AchievementMetric, IconName> = {
  sessions: 'book',
  partsFinished: 'steps',
  streak: 'flame',
  games: 'target',
  wordsLearned: 'stateMastered',
  wholeParts: 'trophy',
};
