import { hash, seeded, shuffle, shuffleOutOfOrder } from './random';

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

  it('never shuffles into the same order, comparing by key when asked', () => {
    const ids = ['a', 'b', 'c', 'd'];
    for (const random of [() => 0.999, () => 0, Math.random]) {
      const order = shuffleOutOfOrder(ids, random);
      expect([...order].sort()).toEqual(ids);
      expect(order).not.toEqual(ids);
    }
    const tiles = [{ text: 'the' }, { text: 'cat' }, { text: 'the' }];
    for (let seed = 0; seed < 50; seed += 1) {
      const order = shuffleOutOfOrder(tiles, seeded(seed), (tile) => tile.text);
      expect(order.map((tile) => tile.text)).not.toEqual(['the', 'cat', 'the']);
    }
  });

  it('keeps the only order there is when every key is the same', () => {
    expect(shuffleOutOfOrder(['x', 'x'], () => 0)).toEqual(['x', 'x']);
    expect(shuffleOutOfOrder(['x'])).toEqual(['x']);
  });
});
