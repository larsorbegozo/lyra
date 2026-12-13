import { useTranslation } from 'react-i18next';

import type { Achievement } from '@/core/quests';

import { earnedAchievements, pendingAchievements } from './achievement-order';
import { QuestBoard } from './quest-board';
import { QuestCard } from './quest-card';
import { achievementTitle } from './titles';

/** Logros, Misiones' third tab (design/DESIGN.md §14): the earned first, then the closest to get. */
export function AchievementsTab({ achievements }: { achievements: readonly Achievement[] }) {
  const { t } = useTranslation();
  const earned = earnedAchievements(achievements);
  return (
    <QuestBoard title={t('quests.got')} done={earned.length} total={achievements.length} tone="star">
      {[...earned, ...pendingAchievements(achievements)].map((achievement) => (
        <QuestCard
          key={achievement.id}
          metric={achievement.metric}
          title={achievementTitle(t, achievement)}
          progress={achievement.progress}
          target={achievement.target}
          seen={achievement.progress}
          completed={achievement.completedOn !== null}
          earnedOn={achievement.completedOn}
        />
      ))}
    </QuestBoard>
  );
}
