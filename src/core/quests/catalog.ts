// The quests and achievements there are (docs/ARCHITECTURE.md, Misiones). Data only: ids are stable, titles are i18n
// keys in the feature that shows them, and the targets are a first draft to retune with closed-test data.

export type QuestMetric =
  | 'rightAnswers'
  | 'sessions'
  | 'studyDays'
  | 'newWords'
  | 'statesUp'
  | 'games'
  | 'partsFinished';

export type AchievementMetric = 'sessions' | 'streak' | 'wordsLearned' | 'rightAnswers' | 'zone1' | 'zone2' | 'zone3';

export interface QuestTemplate {
  id: string;
  metric: QuestMetric;
  target: number;
}

export interface AchievementTemplate {
  id: string;
  metric: AchievementMetric;
  /** Fixed, never "all there are": a target that grows with the app would take an earned achievement away. */
  target: number;
}

const quest = (metric: QuestMetric, target: number, prefix: string): QuestTemplate => ({
  id: `${prefix}.${metric}.${target}`,
  metric,
  target,
});

/**
 * One daily quest is picked from each tier, easiest first. Every tier, and the weekly list, holds quests that can
 * always progress (sessions, right answers), so there is never nothing to pick.
 */
export const DAILY_TIERS: readonly (readonly QuestTemplate[])[] = [
  [quest('sessions', 1, 'daily'), quest('rightAnswers', 10, 'daily'), quest('newWords', 3, 'daily')],
  [quest('rightAnswers', 20, 'daily'), quest('sessions', 2, 'daily'), quest('games', 3, 'daily')],
  [quest('rightAnswers', 40, 'daily'), quest('newWords', 10, 'daily'), quest('statesUp', 3, 'daily'), quest('games', 4, 'daily')],
];

export const WEEKLY_QUESTS: readonly QuestTemplate[] = [
  quest('studyDays', 4, 'weekly'),
  quest('rightAnswers', 150, 'weekly'),
  quest('sessions', 8, 'weekly'),
  quest('newWords', 25, 'weekly'),
  quest('statesUp', 10, 'weekly'),
  quest('games', 4, 'weekly'),
  quest('partsFinished', 1, 'weekly'),
];

export const WEEKLY_COUNT = 2;

const achievement = (metric: AchievementMetric, target: number): AchievementTemplate => ({
  id: `achievement.${metric}.${target}`,
  metric,
  target,
});

// Each family's levels, lowest first (design/DESIGN.md §14, Misiones). A zone's target is the number of parts it has in
// the first pack, not "the whole zone": a topic added later must not take the medal away.
const levels = (metric: AchievementMetric, ...targets: number[]) => targets.map((target) => achievement(metric, target));

export const ACHIEVEMENTS: readonly AchievementTemplate[] = [
  ...levels('sessions', 50, 100, 250, 500),
  ...levels('streak', 7, 30, 100, 365),
  ...levels('wordsLearned', 50, 100, 250, 500),
  ...levels('rightAnswers', 100, 1000, 5000, 10000),
  ...levels('zone1', 20),
  ...levels('zone2', 17),
  ...levels('zone3', 11),
];
