import { STRIP_ASPECT, clusterLines, clusterSizes, layoutClusters, layoutStrip } from './clusters';

const ids = (count: number) => Array.from({ length: count }, (_, index) => `word-${index}`);

describe('clusterSizes', () => {
  it('cuts any part into groups of 4 to 7 that add up to its words', () => {
    for (let count = 4; count <= 80; count += 1) {
      const sizes = clusterSizes(count);
      expect(sizes.reduce((sum, size) => sum + size, 0)).toBe(count);
      for (const size of sizes) {
        expect(size).toBeGreaterThanOrEqual(4);
        expect(size).toBeLessThanOrEqual(7);
      }
    }
  });

  it('keeps a part of fewer than 4 words as one group, and an empty part as none', () => {
    expect(clusterSizes(3)).toEqual([3]);
    expect(clusterSizes(0)).toEqual([]);
    expect(clusterSizes(20)).toEqual([5, 5, 5, 5]);
  });
});

describe('layoutStrip', () => {
  it('gives every word a place on the card, the same every time', () => {
    const clusters = layoutStrip(ids(20));
    expect(clusters).toEqual(layoutStrip(ids(20)));
    expect(clusters.flat().map((star) => star.id)).toEqual(ids(20));
    for (const { x, y } of clusters.flat()) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
  });

  it('keeps each group to its own band, from the left in the order it is taught', () => {
    const clusters = layoutStrip(ids(20));
    for (let index = 1; index < clusters.length; index += 1) {
      const before = Math.max(...clusters[index - 1]!.map((star) => star.x));
      const after = Math.min(...clusters[index]!.map((star) => star.x));
      expect(after).toBeGreaterThan(before);
    }
  });
});

describe('layoutClusters (names)', () => {
  it('keeps the names of a group from running into each other, and is not a grid', () => {
    const layout = { width: 360, columns: 4, rowHeight: 90, starArea: 56, gap: 20 };
    const parts = [20, 25, 26, 27, 18, 22].flatMap((count, part) => ids(count).map((id) => `${id}.${part}`));
    const { clusters } = layoutClusters(parts, layout);
    for (const group of clusters) {
      for (let a = 0; a < group.length; a += 1) {
        for (let b = a + 1; b < group.length; b += 1) {
          const [one, other] = [group[a]!, group[b]!];
          const apart = Math.abs(one.x - other.x) >= 76 || Math.abs(one.y - other.y) >= 76;
          expect([one.id, other.id, apart]).toEqual([one.id, other.id, true]);
        }
      }
    }
    // Stars of a grid share a few columns; scattered ones do not.
    const columns = new Set(clusters.flat().map((star) => Math.round(star.x / 5)));
    expect(columns.size).toBeGreaterThan(8);
  });
});

describe('layoutClusters', () => {
  const layout = { width: 360, columns: 4, rowHeight: 90, starArea: 56, gap: 20 };

  it('puts the groups one under the other, with no two stars close enough to cover each other', () => {
    const { clusters, height } = layoutClusters(ids(20), layout);
    const stars = clusters.flat();
    expect(stars.map((star) => star.id)).toEqual(ids(20));
    expect(layoutClusters(ids(20), layout).clusters).toEqual(clusters);
    for (const star of stars) {
      expect(star.x).toBeGreaterThan(0);
      expect(star.x).toBeLessThan(layout.width);
      expect(star.y).toBeLessThan(height);
    }
    for (let a = 0; a < stars.length; a += 1) {
      for (let b = a + 1; b < stars.length; b += 1) {
        expect(Math.hypot(stars[a]!.x - stars[b]!.x, stars[a]!.y - stars[b]!.y)).toBeGreaterThan(20);
      }
    }
    const tops = clusters.map((group) => Math.min(...group.map((star) => star.y)));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
  });
});

describe('clusterLines', () => {
  it('joins only the groups whose words are all known, as a tree', () => {
    const clusters = layoutStrip(ids(20));
    const firstGroup = new Set(clusters[0]!.map((star) => star.id));
    const lines = clusterLines(clusters, firstGroup, STRIP_ASPECT);
    expect(lines).toHaveLength(clusters[0]!.length - 1);
    for (const [from, to] of lines) {
      expect(firstGroup.has(from)).toBe(true);
      expect(firstGroup.has(to)).toBe(true);
    }
    const almost = new Set([...firstGroup].slice(1));
    expect(clusterLines(clusters, almost, STRIP_ASPECT)).toEqual([]);
  });
});
