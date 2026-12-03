import type { ReviewEvent } from '../learning';
import {
  learningOrder,
  nearestStar,
  scatterStars,
  starLevel,
} from './constellation';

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
