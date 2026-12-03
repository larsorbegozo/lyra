import type { Quest } from '@/core/quests';

import { progressOf, shownQuests } from './quests-seen';

const quest: Quest = { id: 'daily.sessions.1', metric: 'sessions', target: 1, progress: 1, completedOn: null };

describe('what Misiones remembers', () => {
  it('knows a quest by its day, or by the Monday of its week', () => {
    // 3 December 2026 is a Thursday.
    const { daily, weekly } = shownQuests('2026-12-03', [quest], [quest], { '2026-11-30/daily.sessions.1': 1 });
    expect([daily[0]?.seen, weekly[0]?.seen]).toEqual([0, 1]);
    expect(progressOf([...daily, ...weekly])).toEqual({
      '2026-12-03/daily.sessions.1': 1,
      '2026-11-30/daily.sessions.1': 1,
    });
  });
});
