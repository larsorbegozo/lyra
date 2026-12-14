import { ACHIEVEMENTS } from '@/core/quests';
import type { Achievement } from '@/core/quests';

import { FAMILIES, medals } from './medals';

/** The catalog with these targets earned, each family's progress at `progress`. */
const all = (earned: readonly string[], progress = 0): Achievement[] =>
  ACHIEVEMENTS.map((template) => {
    const done = earned.includes(`${template.metric}.${template.target}`);
    return { ...template, progress: done ? template.target : progress, completedOn: done ? '2026-12-01' : null };
  });

const medal = (achievements: Achievement[], family: string) => medals(achievements).find((each) => each.family === family);

describe('medals', () => {
  it('is one per family, all locked for a new learner', () => {
    expect(medals(all([])).map(({ family, tier, next }) => [family, tier, next])).toEqual(
      FAMILIES.map((family) => [family, null, 'bronze']),
    );
  });

  it('shows the highest level earned and the way to the next', () => {
    expect(medal(all(['streak.7', 'streak.30'], 34), 'streak')).toEqual(
      { family: 'streak', tier: 'silver', next: 'gold', progress: 34, target: 100 },
    );
  });

  it('counts the zone being worked on', () => {
    expect(medal(all(['zone1.20'], 5), 'zones')).toMatchObject({ tier: 'bronze', next: 'silver', progress: 5, target: 17 });
  });

  it('keeps the top level once every one is earned', () => {
    expect(medal(all(['zone1.20', 'zone2.17', 'zone3.11']), 'zones')).toMatchObject({
      tier: 'gold',
      next: null,
      progress: 11,
      target: 11,
    });
  });
});
