import { hash, seeded, shuffle } from './random';

describe('repeatable randomness', () => {
  it('keeps the values that skies and quests already depend on', () => {
    expect(hash('')).toBe(2166136261);
    expect(hash('a')).toBe(3826002220);
    const random = seeded(1);
    expect([random(), random()]).toEqual([0.6270739405881613, 0.002735721180215478]);
  });

  it('shuffles without losing items or changing the input', () => {
    const items = ['a', 'b', 'c', 'd', 'e'];
    const order = shuffle(items, seeded(7));
    expect([...order].sort()).toEqual(items);
    expect(shuffle(items, seeded(7))).toEqual(order);
    expect(items).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
});
