import type { ReviewEvent } from '../learning';
import {
  SKY_ASPECT,
  constellationLines,
  currentChapter,
  layoutStars,
  learningOrder,
  nearestStar,
  scatterStars,
  starLevel,
  layoutPath,
  layoutRows,
  pathLines,
} from './constellation';

const ids = Array.from({ length: 20 }, (_, i) => `en-es.word${i}`);

describe('layoutStars', () => {
  it('gives the same points for the same ids, however often it runs', () => {
    expect(layoutStars(ids)).toEqual(layoutStars([...ids]));
  });

  it('keeps every star inside the card with room around it', () => {
    for (const point of layoutStars(ids)) {
      expect(point.x).toBeGreaterThanOrEqual(0.09);
      expect(point.x).toBeLessThanOrEqual(0.91);
      expect(point.y).toBeGreaterThanOrEqual(0.09);
      expect(point.y).toBeLessThanOrEqual(0.91);
    }
  });

  it('spreads the stars: none lands on top of another, as drawn on a wide card', () => {
    for (let chapter = 0; chapter < 10; chapter += 1) {
      const points = layoutStars(ids.map((id) => `${id}.${chapter}`));
      let closest = Number.POSITIVE_INFINITY;
      points.forEach((a, i) =>
        points.slice(i + 1).forEach((b) => {
          closest = Math.min(closest, Math.hypot((a.x - b.x) * SKY_ASPECT, a.y - b.y));
        }),
      );
      expect(closest).toBeGreaterThan(0.06);
    }
  });

  it('gives different ids different places, and has nothing to place for no ids', () => {
    const [a, b] = layoutStars(['one', 'two']);
    expect(a).not.toEqual(b);
    expect(layoutStars([])).toEqual([]);
  });
});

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

const event = (id: string, wordId: string, answeredAt: string): ReviewEvent => ({
  id,
  wordId,
  exerciseType: 'choose-meaning',
  rating: 'good',
  correct: true,
  hintsUsed: 0,
  responseTimeMs: 1,
  answeredAt,
  localDate: answeredAt.slice(0, 10),
  deviceId: 'd',
  targetLanguage: 'en',
  learnerLanguage: 'es',
  packVersion: 1,
});

describe('learningOrder', () => {
  it('orders the words by their first answer, whatever order the events come in, once each', () => {
    const events = [
      event('3', 'b', '2026-01-03T10:00:00Z'),
      event('1', 'a', '2026-01-01T10:00:00Z'),
      event('2', 'b', '2026-01-02T10:00:00Z'),
      event('4', 'a', '2026-01-04T10:00:00Z'),
    ];
    expect(learningOrder(events)).toEqual(['a', 'b']);
  });

  it('is empty without events', () => {
    expect(learningOrder([])).toEqual([]);
  });

  it('ignores placement answers: a word only measured by the test is not learned', () => {
    const probe = (id: string, wordId: string, at: string): ReviewEvent => ({ ...event(id, wordId, at), rating: null });
    const events = [
      probe('1', 'b', '2026-01-01T09:00:00Z'),
      probe('2', 'c', '2026-01-01T09:01:00Z'),
      event('3', 'a', '2026-01-02T10:00:00Z'),
      event('4', 'b', '2026-01-03T10:00:00Z'),
    ];
    expect(learningOrder(events)).toEqual(['a', 'b']);
  });
});

describe('constellationLines', () => {
  it('joins each star to the next one learned', () => {
    expect(constellationLines(['a', 'b', 'c'])).toEqual([
      ['a', 'b'],
      ['b', 'c'],
    ]);
    expect(constellationLines(['a'])).toEqual([]);
    expect(constellationLines([])).toEqual([]);
  });
});

describe('currentChapter', () => {
  const chapters = [['a', 'b'], ['c', 'd'], ['e']];

  it('is the chapter of the word learned most recently, or the first one', () => {
    expect(currentChapter(chapters, [])).toBe(0);
    expect(currentChapter(chapters, ['a', 'c'])).toBe(1);
    expect(currentChapter(chapters, ['a', 'c', 'e'])).toBe(2);
    expect(currentChapter(chapters, ['gone'])).toBe(0);
  });
});

describe('nearestStar', () => {
  const stars = [
    { id: 'a', x: 10, y: 10 },
    { id: 'b', x: 50, y: 10 },
  ];

  it('picks the star closest to the tap, within reach', () => {
    expect(nearestStar(stars, { x: 14, y: 12 }, 32)).toBe('a');
    expect(nearestStar(stars, { x: 40, y: 10 }, 32)).toBe('b');
    expect(nearestStar(stars, { x: 30, y: 10 }, 32)).toBe('a'); // equally far: the first one
  });

  it('picks nothing when the tap is out of reach of every star', () => {
    expect(nearestStar(stars, { x: 200, y: 200 }, 32)).toBeNull();
    expect(nearestStar([], { x: 0, y: 0 }, 32)).toBeNull();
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

describe('layoutPath', () => {
  const ids = Array.from({ length: 20 }, (_, index) => `word-${index}`);

  it('places the words from left to right in order, the same every time', () => {
    const points = layoutPath(ids);
    expect(points).toEqual(layoutPath(ids));
    for (let index = 1; index < points.length; index += 1) expect(points[index]!.x).toBeGreaterThan(points[index - 1]!.x);
    for (const { x, y } of points) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(Math.max(x, y)).toBeLessThanOrEqual(1);
    }
  });

  it('centers a single word', () => {
    expect(layoutPath(['a'])[0]!.x).toBe(0.5);
  });
});

describe('layoutRows', () => {
  it('folds the words into rows that turn back, so the next row starts under where the last ended', () => {
    const places = layoutRows(['a', 'b', 'c', 'd', 'e', 'f', 'g'], 3);
    expect(places.map(({ column, row }) => [column, row])).toEqual([
      [0, 0], [1, 0], [2, 0],
      [2, 1], [1, 1], [0, 1],
      [0, 2],
    ]);
    for (const { drift } of places) expect(Math.abs(drift)).toBeLessThanOrEqual(1);
  });
});

describe('pathLines', () => {
  it('joins each word to the next once both are started', () => {
    const state = (value: 'new' | 'learning') => value;
    const stars = [
      { id: 'a', state: state('learning') },
      { id: 'b', state: state('learning') },
      { id: 'c', state: state('learning') },
      { id: 'd', state: state('new') },
      { id: 'e', state: state('learning') },
    ];
    expect(pathLines(stars)).toEqual([['a', 'b'], ['b', 'c']]);
  });
});
