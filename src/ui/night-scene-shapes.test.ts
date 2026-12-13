import { sceneRidges, scenePines } from './night-scene-shapes';

describe('the night scene shapes', () => {
  it('draws each ridge across the whole width and above its floor', () => {
    for (const ridge of sceneRidges(360, 800)) {
      expect(ridge.points[0].x).toBe(0);
      expect(ridge.points[ridge.points.length - 1].x).toBe(360);
      for (const point of ridge.points) expect(point.y).toBeLessThan(ridge.floor);
    }
  });

  it('stacks the ridges from the far one down to the near one', () => {
    const [far, middle, near] = sceneRidges(360, 800);
    const lowest = (points: { y: number }[]) => Math.max(...points.map((point) => point.y));
    expect(lowest(far.points)).toBeLessThan(lowest(middle.points));
    expect(lowest(middle.points)).toBeLessThan(lowest(near.points));
  });

  it('keeps every pine inside the screen and out of the middle', () => {
    for (const pine of scenePines(360, 800)) {
      expect(pine.x).toBeGreaterThanOrEqual(0);
      expect(pine.x).toBeLessThanOrEqual(360);
      expect(Math.abs(pine.x - 180)).toBeGreaterThan(100);
    }
  });

  it('is the same scene every time', () => {
    expect(sceneRidges(360, 800)).toEqual(sceneRidges(360, 800));
    expect(scenePines(360, 800)).toEqual(scenePines(360, 800));
  });
});
