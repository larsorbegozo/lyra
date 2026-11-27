import type { CardState } from '@/core/learning';
import type { StoredChapter, StoredWord } from '@/data/word-repository';

import { buildEntries } from '../vocabulary/word-entries';
import { buildSky, litCount } from './sky';

const word = (id: string, chapterId: string | null): StoredWord => ({
  id,
  term: id,
  translations: ['x'],
  hint: null,
  example: null,
  exampleTranslation: null,
  audio: null,
  exampleAudio: null,
  soundsLike: [],
  packId: 'en:es',
  chapterId,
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

// Three chapters of unequal size: w0-w19, w20-w39 and w40-w44.
const chapters: StoredChapter[] = [
  { id: 'c0', title: 'Conectores 1' },
  { id: 'c1', title: 'Verbos 1' },
  { id: 'c2', title: 'Colores 1' },
];
const words = Array.from({ length: 45 }, (_, i) => word(`w${i}`, `c${Math.floor(i / 20)}`));
const now = new Date('2026-02-01T00:00:00.000Z');
const later = '2026-03-01T00:00:00.000Z';
const entries = (cards: CardState[]) => buildEntries(words, new Map(cards.map((c) => [c.wordId, c])), now);

describe('buildSky', () => {
  it('makes a sky of each chapter of the pack, in its order and with its title, with a star for each word', () => {
    const sky = buildSky(entries([]), [], chapters);
    expect(sky.chapters.map((chapter) => chapter.stars.length)).toEqual([20, 20, 5]);
    expect(sky.chapters.map((chapter) => chapter.title)).toEqual(['Conectores 1', 'Verbos 1', 'Colores 1']);
    expect(sky.chapters[1]?.stars[0]?.id).toBe('w20');
    expect(buildSky(entries([]), [], chapters).chapters[0]?.stars).toEqual(sky.chapters[0]?.stars);
  });

  it('gives each star the state of its word, and marks the ones with a review due', () => {
    const sky = buildSky(
      entries([card('w0', 100, later), card('w1', 10, later), card('w2', 10, '2026-01-31T00:00:00.000Z')]),
      ['w0', 'w1', 'w2'],
      chapters,
    );
    const [w0, w1, w2, w3] = sky.chapters[0]?.stars ?? [];
    expect([w0?.state, w1?.state, w2?.state, w3?.state]).toEqual(['mastered', 'familiar', 'familiar', 'new']);
    expect([w0?.due, w1?.due, w2?.due, w3?.due]).toEqual([false, false, true, false]);
  });

  it('joins the learned words of a chapter in the order they were learned, and none across chapters', () => {
    const sky = buildSky(entries([]), ['w3', 'w25', 'w1', 'w22'], chapters);
    expect(sky.chapters[0]?.lines).toEqual([['w3', 'w1']]);
    expect(sky.chapters[1]?.lines).toEqual([['w25', 'w22']]);
    expect(sky.chapters[2]?.lines).toEqual([]);
  });

  it('works on the chapter of the word learned last, or the first one when nothing was learned', () => {
    expect(buildSky(entries([]), [], chapters).current).toBe(0);
    expect(buildSky(entries([]), ['w1', 'w41'], chapters).current).toBe(2);
  });

  it('works from the start chapter of a placed learner until something is taught there', () => {
    const working = { taught: [], startChapterId: 'c1' };
    expect(buildSky(entries([]), [], chapters, working).current).toBe(1);
    // A check lights and joins its star, but does not move where the learner is.
    expect(buildSky(entries([]), ['w3'], chapters, working).current).toBe(1);
    expect(buildSky(entries([]), ['w3', 'w41'], chapters, { ...working, taught: ['w41'] }).current).toBe(2);
  });

  it('marks the words still to be checked, only while they have no card', () => {
    const checked = buildEntries(words, new Map([['w1', card('w1', 10, later)]]), now, new Set(['w0', 'w1']));
    expect(checked.slice(0, 3).map((entry) => entry.toCheck)).toEqual([true, false, false]);
  });

  it('has no chapters without words', () => {
    expect(buildSky([], [], chapters)).toEqual({ chapters: [], current: 0 });
  });

  it('skips a chapter with no installed word and leaves out a word that has no chapter', () => {
    const loose = [word('a', 'c1'), word('b', null), word('c', 'c1')];
    const sky = buildSky(buildEntries(loose, new Map(), now), [], chapters);
    expect(sky.chapters.map((chapter) => chapter.title)).toEqual(['Verbos 1']);
    expect(sky.chapters[0]?.entries.map((entry) => entry.word.id)).toEqual(['a', 'c']);
  });

  it('counts the lit stars of a chapter: the words already started', () => {
    const sky = buildSky(entries([card('w0', 100, later), card('w1', 10, later)]), ['w0', 'w1'], chapters);
    expect(sky.chapters.map(litCount)).toEqual([2, 0, 0]);
  });
});
