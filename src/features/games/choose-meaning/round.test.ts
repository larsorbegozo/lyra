import { testWord } from '../test-words';
import { optionStatus, planMeaningRound } from './round';

const word = testWord('save', 'save', ['guardar', 'ahorrar']);
const others = [
  testWord('keep', 'keep', ['guardar']),
  testWord('cat', 'cat', ['gato']),
  testWord('dog', 'dog', ['perro']),
  testWord('fish', 'fish', ['pez']),
  testWord('bird', 'bird', ['pájaro']),
  testWord('twin', 'twin', ['  Gato ']),
  testWord('save', 'save', ['guardar', 'ahorrar']),
];

describe('planMeaningRound', () => {
  it('shows the right translation and three others, shuffled', () => {
    const round = planMeaningRound(word, others, () => 0.3);
    expect(round.options).toHaveLength(4);
    expect(round.options.filter((option) => option.wordId === 'save')).toEqual([
      { wordId: 'save', text: 'guardar / ahorrar' },
    ]);
  });

  it('never offers a synonym of the answer, the word itself, or two tiles that read the same', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      let state = seed + 1;
      const random = () => {
        state = (state * 16807) % 2147483647;
        return state / 2147483647;
      };
      const { options } = planMeaningRound(word, others, random);
      expect(options.map((option) => option.wordId)).not.toContain('keep');
      const texts = options.map((option) => option.text.trim().toLowerCase());
      expect(new Set(texts).size).toBe(texts.length);
      expect(options.filter((option) => option.wordId === 'save')).toHaveLength(1);
    }
  });

  it('shows fewer tiles when the pack gives too few other words, and just the answer when it gives none', () => {
    expect(planMeaningRound(word, [others[1]], () => 0.5).options).toHaveLength(2);
    expect(planMeaningRound(word, [], () => 0.5).options).toEqual([{ wordId: 'save', text: 'guardar / ahorrar' }]);
  });
});

describe('optionStatus', () => {
  const round = planMeaningRound(word, others, () => 0.3);
  const wrong = round.options.find((option) => option.wordId !== 'save');
  const right = round.options.find((option) => option.wordId === 'save');

  it('leaves every tile open before the learner answers', () => {
    expect(round.options.map((option) => optionStatus(round, option, null))).toEqual(['idle', 'idle', 'idle', 'idle']);
  });

  it('marks a right answer, and reveals the right tile after a wrong one while the rest dim', () => {
    if (!wrong || !right) throw new Error('The round has a right and a wrong tile.');
    expect(optionStatus(round, right, 'save')).toBe('correct');
    expect(optionStatus(round, wrong, 'save')).toBe('disabled');
    expect(optionStatus(round, right, wrong.wordId)).toBe('correct');
    expect(optionStatus(round, wrong, wrong.wordId)).toBe('wrong');
    const other = round.options.find((option) => option.wordId !== 'save' && option !== wrong);
    expect(other && optionStatus(round, other, wrong.wordId)).toBe('disabled');
  });
});
