import type { TFunction } from 'i18next';

import type { AchievementTemplate, QuestTemplate } from '@/core/quests';

export const questTitle = (t: TFunction, { metric, target }: Pick<QuestTemplate, 'metric' | 'target'>): string =>
  t(`quests.title.${metric}`, { count: target });

export const achievementTitle = (
  t: TFunction,
  { metric, target }: Pick<AchievementTemplate, 'metric' | 'target'>,
): string => t(`quests.achievement.${metric}`, { count: target });
