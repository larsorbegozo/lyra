import type { CardState } from '@/core/learning';
import type { StoredWord } from '@/data/word-repository';

import { buildEntries } from '../vocabulary/word-entries';
import { buildSky } from './sky';

const word = (id: string): StoredWord => ({
  id,
  term: id,
  translations: ['x'],
  hint: null,
  example: null,
  exampleTranslation: null,
  audio: null,
  exampleAudio: null,
  packId: 'en:es',
});
const card = (wordId: string, stability: number, dueAt: string): CardState => ({
  wordId,
  phase: 'review',
  dueAt,
  lastReviewAt: '2026-01-01T00:00:00.000Z',
  reps: 3,
  lapses: 0,
  memory: {
    stability,
    stabilityFast: stability,
    difficulty: 5,
    scheduledDays: 1,
    learningStep: 0,
    scheduleStatus: 'review',
  },
});

const words = Array.from({ length: 45 }, (_, i) => word(`w${i}`));
const now = new Date('2026-02-01T00:00:00.000Z');
const later = '2026-03-01T00:00:00.000Z';
const entries = (cards: CardState[]) => buildEntries(words, new Map(cards.map((c) => [c.wordId, c])), now);

describe('buildSky', () => {
  it('splits the pack into chapters of 20 with a star for each word, placed the same way every time', () => {
    const sky = buildSky(entries([]), []);
    expect(sky.chapters.map((chapter) => chapter.stars.length)).toEqual([20, 20, 5]);
    expect(sky.chapters[1]?.stars[0]?.id).toBe('w20');
    expect(buildSky(entries([]), []).chapters[0]?.stars).toEqual(sky.chapters[0]?.stars);
  });

  it('lights the stars by state, one step dimmer and pulsing while a review is due', () => {
    const sky = buildSky(
      entries([card('w0', 100, later), card('w1', 10, later), card('w2', 10, '2026-01-31T00:00:00.000Z')]),
      ['w0', 'w1', 'w2'],
    );
    const [w0, w1, w2, w3] = sky.chapters[0]?.stars ?? [];
    expect([w0?.level, w1?.level, w2?.level, w3?.level]).toEqual([3, 2, 1, 0]);
    expect([w0?.due, w1?.due, w2?.due, w3?.due]).toEqual([false, false, true, false]);
  });

  it('joins the learned words of a chapter in the order they were learned, and none across chapters', () => {
    const sky = buildSky(entries([]), ['w3', 'w25', 'w1', 'w22']);
    expect(sky.chapters[0]?.lines).toEqual([['w3', 'w1']]);
    expect(sky.chapters[1]?.lines).toEqual([['w25', 'w22']]);
    expect(sky.chapters[2]?.lines).toEqual([]);
  });

  it('works on the chapter of the word learned last, or the first one when nothing was learned', () => {
    expect(buildSky(entries([]), []).current).toBe(0);
    expect(buildSky(entries([]), ['w1', 'w41']).current).toBe(2);
  });

  it('has no chapters without words', () => {
    expect(buildSky([], [])).toEqual({ chapters: [], current: 0 });
  });
});
