import { streakArt } from './streak-art';

describe('streakArt', () => {
  it('changes flame at 1, 7, 30, 100 and 365 days', () => {
    const tiers = [0, 1, 6, 7, 29, 30, 99, 100, 364, 365, 900].map((days) => streakArt(days).from);
    expect(tiers).toEqual([0, 1, 1, 7, 7, 30, 30, 100, 100, 365, 365]);
  });
});
