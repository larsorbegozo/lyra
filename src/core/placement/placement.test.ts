import { PLACEMENT_MAX_ITEMS, PLACEMENT_MIN_ITEMS, placementPosterior, placementStep } from './placement';
import type { PlacementAnswer, PlacementChapter, PlacementStep } from './placement';

/** A pack of `count` chapters of 20 words each, ids `c<chapter>w<word>`. */
const pack = (count: number, size = 20): PlacementChapter[] =>
  Array.from({ length: count }, (_, c) => ({
    id: `chapter-${c}`,
    wordIds: Array.from({ length: size }, (_, w) => `c${c}w${w}`),
  }));

const chapterOf = (wordId: string): number => Number(wordId.slice(1, wordId.indexOf('w')));

/** Seeded random numbers (mulberry32), so every run of these tests is the same. */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Learner {
  /** The first chapter they mostly do not know. */
  level: number;
  /** Whether they guess among the four meanings instead of tapping "No lo sé". */
  guesses: boolean;
}

/** Takes the test as `learner` would: knowing words well below their level, few above it, and a slope in between. */
function takeTest(chapters: readonly PlacementChapter[], learner: Learner, next: () => number) {
  const answers: PlacementAnswer[] = [];
  for (;;) {
    const step: PlacementStep = placementStep(chapters, answers);
    if (step.done) return { startChapter: step.startChapter, items: answers.length };
    const known = 1 / (1 + Math.exp(-1.5 * (learner.level - 0.5 - chapterOf(step.nextWordId))));
    const correct = next() < known || (learner.guesses && next() < 0.25);
    answers.push({ wordId: step.nextWordId, correct, optionCount: 4 });
  }
}

function simulate(chapterCount: number, levels: readonly number[], guesses: boolean) {
  const chapters = pack(chapterCount);
  const next = random(7);
  const runs = levels.flatMap((level) =>
    Array.from({ length: 100 }, () => ({ level, ...takeTest(chapters, { level, guesses }, next) })),
  );
  const share = (test: (run: (typeof runs)[number]) => boolean) => runs.filter(test).length / runs.length;
  return {
    meanError: runs.reduce((sum, run) => sum + Math.abs(run.startChapter - run.level), 0) / runs.length,
    placedHigh: share((run) => run.startChapter > run.level),
    farTooHigh: share((run) => run.startChapter > run.level + 3),
    items: runs.map((run) => run.items),
  };
}

describe('placementStep', () => {
  it('starts in the middle of the pack, at the middle word of the middle chapter', () => {
    expect(placementStep(pack(21), [])).toEqual({ done: false, nextWordId: 'c10w9' });
  });

  it('moves up after a right answer and down after a wrong one', () => {
    const chapters = pack(21);
    const up = placementStep(chapters, [{ wordId: 'c10w9', correct: true, optionCount: 4 }]);
    const down = placementStep(chapters, [{ wordId: 'c10w9', correct: false, optionCount: 4 }]);
    expect(up.done || chapterOf(up.nextWordId)).toBeGreaterThan(10);
    expect(down.done || chapterOf(down.nextWordId)).toBeLessThan(10);
  });

  it('gives the same step for the same answers, so a test can be replayed from its events', () => {
    const answers: PlacementAnswer[] = [
      { wordId: 'c10w9', correct: true, optionCount: 4 },
      { wordId: 'c15w9', correct: false, optionCount: 4 },
    ];
    expect(placementStep(pack(21), answers)).toEqual(placementStep(pack(21), [...answers]));
  });

  it('never asks the same word twice and moves to a neighbour once a chapter is used up', () => {
    const chapters = pack(3, 2);
    const answers: PlacementAnswer[] = [];
    for (let i = 0; i < 6; i += 1) {
      const step = placementStep(chapters, answers);
      if (step.done) break;
      answers.push({ wordId: step.nextWordId, correct: false, optionCount: 4 });
    }
    expect(new Set(answers.map((answered) => answered.wordId)).size).toBe(answers.length);
    expect(answers).toHaveLength(6);
  });

  it('stops when every word was asked, even before the minimum', () => {
    const chapters = pack(2, 2);
    const answers = chapters
      .flatMap((chapter) => chapter.wordIds)
      .map((wordId) => ({ wordId, correct: false, optionCount: 4 }));
    expect(placementStep(chapters, answers)).toEqual({ done: true, startChapter: 0 });
  });

  it('places someone who knows nothing at the first chapter and someone who knows everything at the last', () => {
    const chapters = pack(21);
    const all = (correct: boolean) => {
      const answers: PlacementAnswer[] = [];
      for (;;) {
        const step = placementStep(chapters, answers);
        if (step.done) return step.startChapter;
        answers.push({ wordId: step.nextWordId, correct, optionCount: 4 });
      }
    };
    expect(all(false)).toBe(0);
    expect(all(true)).toBe(20);
  });

  it('refuses a pack with no chapters', () => {
    expect(() => placementStep([], [])).toThrow('at least one chapter');
  });

  it('places honest learners within about a chapter, rarely too high, in 12 to 24 words', () => {
    const result = simulate(21, [0, 2, 5, 8, 10, 12, 15, 18, 21], false);
    expect(result.meanError).toBeLessThan(1.5);
    expect(result.placedHigh).toBeLessThan(0.01);
    expect(Math.min(...result.items)).toBeGreaterThanOrEqual(PLACEMENT_MIN_ITEMS);
    expect(Math.max(...result.items)).toBeLessThanOrEqual(PLACEMENT_MAX_ITEMS);
  });

  it('copes with learners who guess instead of saying they do not know', () => {
    const result = simulate(21, [0, 2, 5, 8, 10, 12, 15, 18, 21], true);
    expect(result.meanError).toBeLessThan(1.5);
    expect(result.placedHigh).toBeLessThan(0.1);
    expect(result.farTooHigh).toBeLessThan(0.02);
  });

  it('needs about as many words for a pack five times larger', () => {
    const result = simulate(100, [0, 10, 30, 50, 70, 90, 100], false);
    expect(result.meanError).toBeLessThan(1.5);
    expect(result.placedHigh).toBeLessThan(0.01);
    expect(Math.max(...result.items)).toBeLessThanOrEqual(PLACEMENT_MAX_ITEMS);
  });
});

describe('placementPosterior', () => {
  it('starts even and always sums to 1', () => {
    const chapters = pack(4);
    expect(placementPosterior(chapters, [])).toEqual([0.2, 0.2, 0.2, 0.2, 0.2]);
    const after = placementPosterior(chapters, [{ wordId: 'c1w0', correct: true, optionCount: 4 }]);
    expect(after.reduce((sum, p) => sum + p, 0)).toBeCloseTo(1, 10);
  });

  it('learns less from a right answer when guessing was easier', () => {
    const chapters = pack(4);
    const fromFour = placementPosterior(chapters, [{ wordId: 'c2w0', correct: true, optionCount: 4 }]);
    const fromTwo = placementPosterior(chapters, [{ wordId: 'c2w0', correct: true, optionCount: 2 }]);
    expect(fromTwo[0]).toBeGreaterThan(fromFour[0]);
  });

  it('ignores answers to words outside the pack', () => {
    const chapters = pack(4);
    expect(placementPosterior(chapters, [{ wordId: 'elsewhere', correct: true, optionCount: 4 }])).toEqual(
      placementPosterior(chapters, []),
    );
  });
});
