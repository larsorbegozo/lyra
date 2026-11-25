import type { ReviewEvent } from '../learning';
import {
  CHAPTER_SIZE,
  SKY_ASPECT,
  constellationLines,
  currentChapter,
  layoutStars,
  learningOrder,
  nearestStar,
  splitChapters,
  starLevel,
} from './constellation';

const ids = Array.from({ length: 20 }, (_, i) => `en-es.word${i}`);

describe('splitChapters', () => {
  it('cuts consecutive chapters of 20, the last one shorter', () => {
    const chapters = splitChapters(Array.from({ length: 45 }, (_, i) => i));
    expect(chapters.map((chapter) => chapter.length)).toEqual([20, 20, 5]);
    expect(chapters[1]?.[0]).toBe(20);
    expect(CHAPTER_SIZE).toBe(20);
  });

  it('gives no chapters for no words', () => {
    expect(splitChapters([])).toEqual([]);
  });
});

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
