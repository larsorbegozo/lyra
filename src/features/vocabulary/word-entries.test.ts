import type { CardState } from '@/core/learning';
import { testWord } from '@/features/games/test-words';

import { buildEntries, searchEntries, searchKey } from './word-entries';

const card = (wordId: string, phase: CardState['phase'], stability: number, dueAt: string): CardState => ({
  wordId,
  phase,
  dueAt,
  lastReviewAt: '2026-01-01T00:00:00.000Z',
  reps: 2,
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

const now = new Date('2026-02-01T00:00:00.000Z');
const words = [
  testWord('year', 'year', ['año']),
  testWord('coffee', 'coffee', ['café']),
  testWord('save', 'save', ['guardar', 'ahorrar']),
  testWord('old', 'old', ['viejo']),
];
const cards = new Map([
  ['year', card('year', 'review', 100, '2026-03-01T00:00:00.000Z')],
  ['coffee', card('coffee', 'review', 10, '2026-01-31T00:00:00.000Z')],
  ['save', card('save', 'learning', 0.5, '2026-02-01T00:10:00.000Z')],
]);
const entries = buildEntries(words, cards, now);

describe('buildEntries', () => {
  it('gives each word its state and whether a review is waiting, in the order of the words', () => {
    expect(entries.map(({ word: w, state, due }) => [w.id, state, due])).toEqual([
      ['year', 'mastered', false],
      ['coffee', 'familiar', true],
      ['save', 'learning', false],
      ['old', 'new', false],
    ]);
  });
});

describe('searchEntries', () => {
  const ids = (list: ReturnType<typeof searchEntries>) => list.map((entry) => entry.word.id);

  it('keeps everything with no search', () => {
    expect(ids(searchEntries(entries, ''))).toEqual(['year', 'coffee', 'save', 'old']);
    expect(ids(searchEntries(entries, '   '))).toEqual(['year', 'coffee', 'save', 'old']);
  });

  it('searches the term and every translation, ignoring case and accents', () => {
    expect(ids(searchEntries(entries, 'AÑO'))).toEqual(['year']);
    expect(ids(searchEntries(entries, 'cafe'))).toEqual(['coffee']);
    expect(ids(searchEntries(entries, 'ahorr'))).toEqual(['save']);
    expect(ids(searchEntries(entries, 'ye'))).toEqual(['year']);
  });

  it('finds nothing for an unknown text', () => {
    expect(ids(searchEntries(entries, 'zzz'))).toEqual([]);
  });
});

describe('searchKey', () => {
  it('strips accents and lowercases', () => {
    expect(searchKey('Café ÁÑO')).toBe('cafe ano');
  });
});
