import { returningReviews } from './returning-reviews';

const at = (day: number, hour = 12) => new Date(2026, 0, day, hour).toISOString();

describe('returningReviews', () => {
  it('counts the words of the first day after today, by local date', () => {
    expect(returningReviews([at(12), at(11, 23), at(11, 0), at(10, 23)], new Date(2026, 0, 10, 9))).toEqual({
      date: '2026-01-11',
      count: 2,
    });
  });

  it('is null when nothing is waiting on a later day', () => {
    expect(returningReviews([], new Date(2026, 0, 10))).toBeNull();
    expect(returningReviews([at(10)], new Date(2026, 0, 10))).toBeNull();
  });
});
