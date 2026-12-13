import type { Achievement } from '@/core/quests';

import { earnedAchievements, pendingAchievements } from './achievement-order';

const achievement = (id: string, progress: number, completedOn: string | null = null): Achievement => ({
  id,
  metric: 'sessions',
  target: 10,
  progress,
  completedOn,
});
const ids = (list: Achievement[]) => list.map(({ id }) => id);

const all = [
  achievement('old', 10, '2026-11-01'),
  achievement('far', 1),
  achievement('near', 9),
  achievement('new', 10, '2026-12-01'),
  achievement('tied', 1),
];

describe('achievement orders', () => {
  it('lists the earned newest first', () => {
    expect(ids(earnedAchievements(all))).toEqual(['new', 'old']);
  });

  it('lists the rest closest first, ties as the catalog has them', () => {
    expect(ids(pendingAchievements(all))).toEqual(['near', 'far', 'tied']);
  });

});
