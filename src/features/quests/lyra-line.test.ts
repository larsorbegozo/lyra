import type { Quest } from '@/core/quests';

import { lyraMood, lyraVariant } from './lyra-line';

const quest = (progress: number, done = false): Quest => ({
  id: `daily.sessions.${progress}`,
  metric: 'sessions',
  target: 5,
  progress,
  completedOn: done ? '2026-12-03' : null,
});

describe("Lyra's line", () => {
  it.each([
    ['notStarted', [quest(0), quest(0), quest(0)]],
    ['underWay', [quest(2), quest(0), quest(0)]],
    ['underWay', [quest(5, true), quest(0), quest(0)]],
    ['oneLeft', [quest(5, true), quest(5, true), quest(0)]],
    ['allDone', [quest(5, true), quest(5, true), quest(5, true)]],
  ] as const)('reads %s from today', (mood, daily) => {
    expect(lyraMood(daily)).toBe(mood);
  });

  it('holds all day and changes over the days', () => {
    expect(lyraVariant('2026-12-03')).toBe(lyraVariant('2026-12-03'));
    const week = Array.from({ length: 7 }, (_, day) => lyraVariant(`2026-12-0${day + 1}`));
    expect(new Set(week).size).toBeGreaterThan(1);
  });
});
