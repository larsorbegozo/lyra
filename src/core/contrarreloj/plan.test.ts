import { planPass, runRandom, showsRightTranslation } from './plan';

const words = Array.from({ length: 12 }, (_, i) => `word-${i}`);
const questions = Array.from({ length: 400 }, (_, i) => i);

describe('the seeded plan of a timed run', () => {
  it('asks every word once in each pass', () => {
    for (const pass of [0, 1, 2]) expect(planPass('seed', words, pass).sort()).toEqual([...words].sort());
  });

  it('gives the same run for the same seed and words, whatever order they arrive in', () => {
    expect(planPass('seed', [...words].reverse(), 1)).toEqual(planPass('seed', words, 1));
    expect(showsRightTranslation('seed', 5)).toBe(showsRightTranslation('seed', 5));
    expect(runRandom('seed', 'options', 3)()).toBe(runRandom('seed', 'options', 3)());
  });

  it('gives another run for another seed or another pass', () => {
    expect(planPass('other', words, 0)).not.toEqual(planPass('seed', words, 0));
    expect(planPass('seed', words, 1)).not.toEqual(planPass('seed', words, 0));
  });

  it('shows a right translation on about half the cards', () => {
    const right = questions.filter((question) => showsRightTranslation('seed', question)).length;
    expect(right).toBeGreaterThan(160);
    expect(right).toBeLessThan(240);
  });
});
