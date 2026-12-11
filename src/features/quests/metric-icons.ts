import type { AchievementMetric, QuestMetric } from '@/core/quests';
import type { IconName } from '@/ui/icon';

/** The icon of each metric, all ones the app already draws (design/DESIGN.md §14, Misiones). */
export const METRIC_ICONS: Record<QuestMetric | AchievementMetric, IconName> = {
  rightAnswers: 'check',
  sessions: 'book',
  studyDays: 'flame',
  streak: 'flame',
  newWords: 'stateLearning',
  statesUp: 'stateFamiliar',
  games: 'target',
  partsFinished: 'steps',
  wordsLearned: 'stateMastered',
  wholeParts: 'trophy',
};
