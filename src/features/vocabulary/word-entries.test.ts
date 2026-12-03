import type { CardState } from '@/core/learning';
import type { StoredWord } from '@/data/word-repository';

import { buildEntries, filterEntries, searchKey } from './word-entries';

const word = (id: string, term: string, translations: string[]): StoredWord => ({
  id,
  term,
  translations,
  hint: null,
  definition: null,
  example: null,
  exampleTranslation: null,
  audio: null,
  exampleAudio: null,
  exampleSlowAudio: null,
  soundsLike: [], partOfSpeech: null, citationForm: null,
  packId: 'en:es',
  chapterId: null,
});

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
  word('year', 'year', ['año']),
  word('coffee', 'coffee', ['café']),
  word('save', 'save', ['guardar', 'ahorrar']),
  word('old', 'old', ['viejo']),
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

describe('filterEntries', () => {
  const ids = (list: ReturnType<typeof filterEntries>) => list.map((entry) => entry.word.id);

  it('keeps everything for all states and no search', () => {
    expect(ids(filterEntries(entries, 'all', ''))).toEqual(['year', 'coffee', 'save', 'old']);
    expect(ids(filterEntries(entries, 'all', '   '))).toEqual(['year', 'coffee', 'save', 'old']);
  });

  it('filters by state', () => {
    expect(ids(filterEntries(entries, 'new', ''))).toEqual(['old']);
    expect(ids(filterEntries(entries, 'mastered', ''))).toEqual(['year']);
  });

  it('searches the term and every translation, ignoring case and accents', () => {
    expect(ids(filterEntries(entries, 'all', 'AÑO'))).toEqual(['year']);
    expect(ids(filterEntries(entries, 'all', 'cafe'))).toEqual(['coffee']);
    expect(ids(filterEntries(entries, 'all', 'ahorr'))).toEqual(['save']);
    expect(ids(filterEntries(entries, 'all', 'ye'))).toEqual(['year']);
  });

  it('combines the state and the search, and finds nothing for an unknown text', () => {
    expect(ids(filterEntries(entries, 'new', 'year'))).toEqual([]);
    expect(ids(filterEntries(entries, 'all', 'zzz'))).toEqual([]);
  });
});

describe('searchKey', () => {
  it('strips accents and lowercases', () => {
    expect(searchKey('Café ÁÑO')).toBe('cafe ano');
  });
});
