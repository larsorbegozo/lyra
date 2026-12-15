import { scatterStars, starLevel } from './constellation';

describe('starLevel', () => {
  it('follows the state: dim, soft, bright, gold', () => {
    expect([
      starLevel('new', false),
      starLevel('learning', false),
      starLevel('familiar', false),
      starLevel('mastered', false),
    ]).toEqual([0, 1, 2, 3]);
  });

  it('drops a learned star one step while a review is due, and leaves a new word alone', () => {
    expect([
      starLevel('new', true),
      starLevel('learning', true),
      starLevel('familiar', true),
      starLevel('mastered', true),
    ]).toEqual([0, 0, 1, 2]);
  });
});

describe('scatterStars', () => {
  it('scatters the same sky for the same seed, inside the card', () => {
    const sky = scatterStars(40, 'welcome');
    expect(sky).toHaveLength(40);
    expect(scatterStars(40, 'welcome')).toEqual(sky);
    expect(scatterStars(40, 'other')).not.toEqual(sky);
    expect(sky.every(({ x, y }) => x >= 0 && x < 1 && y >= 0 && y < 1)).toBe(true);
  });
});
