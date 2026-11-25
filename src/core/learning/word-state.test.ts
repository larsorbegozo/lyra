import { FAMILIAR_STABILITY_DAYS, isDue, MASTERED_STABILITY_DAYS, WORD_STATES, wordState } from './word-state';
import type { CardState } from './types';

const card = (phase: CardState['phase'], stability: number, dueAt = '2026-02-01T00:00:00.000Z'): CardState => ({
  wordId: 'w',
  phase,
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

describe('wordState', () => {
  it('is new until the word has been answered', () => {
    expect(wordState(null)).toBe('new');
  });

  it('is learning while a card is in its steps or being relearned, however stable it looks', () => {
    expect(wordState(card('learning', 0.5))).toBe('learning');
    expect(wordState(card('relearning', 90))).toBe('learning');
    expect(wordState(card('new', 100))).toBe('learning');
  });

  it('is learning, familiar or mastered by the stability of a reviewed card, at the exact thresholds', () => {
    expect(wordState(card('review', FAMILIAR_STABILITY_DAYS - 0.01))).toBe('learning');
    expect(wordState(card('review', FAMILIAR_STABILITY_DAYS))).toBe('familiar');
    expect(wordState(card('review', MASTERED_STABILITY_DAYS - 0.01))).toBe('familiar');
    expect(wordState(card('review', MASTERED_STABILITY_DAYS))).toBe('mastered');
    expect(wordState(card('review', 400))).toBe('mastered');
  });

  it('has thresholds in order, and lists the states from least to most known', () => {
    expect(FAMILIAR_STABILITY_DAYS).toBeLessThan(MASTERED_STABILITY_DAYS);
    expect(WORD_STATES).toEqual(['new', 'learning', 'familiar', 'mastered']);
  });
});

describe('isDue', () => {
  const now = new Date('2026-02-01T00:00:00.000Z');

  it('is due from the moment it is due, not before, and never for a word never studied', () => {
    expect(isDue(card('review', 10, '2026-02-01T00:00:00.000Z'), now)).toBe(true);
    expect(isDue(card('review', 10, '2026-01-31T23:59:59.000Z'), now)).toBe(true);
    expect(isDue(card('review', 10, '2026-02-01T00:00:01.000Z'), now)).toBe(false);
    expect(isDue(null, now)).toBe(false);
  });
});
