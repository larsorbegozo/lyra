// Repeatable randomness, the same in every JavaScript engine: what lets a sky, a day's quests or a timed run come out
// identical on every device from the same text.

/** FNV-1a: a small, stable number from a string. */
export function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) value = Math.imul(value ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return value;
}

/** mulberry32: a seeded generator of numbers in [0, 1). The same seed always gives the same sequence. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A uniform shuffle (Fisher–Yates) as a new array. `random` is injectable so a seed or a test controls the order. */
export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const order = [...items];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/**
 * A shuffle that never reads the same as `items`, compared by `keyOf` (two items with the same key are
 * interchangeable, like two tiles that both say "the"). If the shuffle happens to read the same, it is rotated by one,
 * which reads differently unless every key is the same, and then no other order exists.
 */
export function shuffleOutOfOrder<T>(
  items: readonly T[],
  random: () => number = Math.random,
  keyOf: (item: T) => unknown = (item) => item,
): T[] {
  const order = shuffle(items, random);
  const unchanged = order.every((item, i) => keyOf(item) === keyOf(items[i]));
  return unchanged && order.length > 1 ? [...order.slice(1), order[0]] : order;
}
