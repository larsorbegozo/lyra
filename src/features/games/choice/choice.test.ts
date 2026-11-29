import { testWord } from '../test-words';
import { shownTranslation } from '../../vocabulary/translations';
import { choiceStatus, distractorPool, pickDistractors, planChoiceOptions } from './choice';

const word = testWord('save', 'save', ['guardar', 'ahorrar']);
const others = [
  testWord('keep', 'keep', ['guardar']),
  testWord('cat', 'cat', ['gato']),
  testWord('dog', 'dog', ['perro']),
  testWord('fish', 'fish', ['pez']),
  testWord('bird', 'bird', ['pájaro']),
  testWord('twin', 'twin', ['  Gato ']),
  testWord('homograph', 'Save', ['rescatar']),
  testWord('save', 'save', ['guardar', 'ahorrar']),
];

/** A small deterministic generator, so a test can try many orders. */
const seeded = (seed: number) => {
  let state = seed + 1;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
};

describe('pickDistractors', () => {
  it('never offers the word itself, a synonym of the answer, a word with the same term, or a repeat', () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const picked = pickDistractors(word, others, seeded(seed));
      const ids = picked.map((other) => other.id);
      expect(ids).not.toEqual(expect.arrayContaining(['keep']));
      expect(ids).not.toContain('save');
      expect(ids).not.toContain('homograph');
      expect(ids).not.toEqual(expect.arrayContaining(['cat', 'twin']));
      expect(picked.length).toBeLessThanOrEqual(3);
    }
  });

  it('gives fewer when the pack has too few other words, and none when it has none', () => {
    expect(pickDistractors(word, [others[1]])).toHaveLength(1);
    expect(pickDistractors(word, [])).toEqual([]);
  });
});

describe('words of the same kind', () => {
  const kind = (id: string, partOfSpeech: 'noun' | 'verb' | null) => ({ ...testWord(id), partOfSpeech });
  const verbs = ['v1', 'v2', 'v3', 'v4'].map((id) => kind(id, 'verb'));
  const nouns = ['n1', 'n2', 'n3', 'n4'].map((id) => kind(id, 'noun'));

  it('offers wrong answers of the same part of speech', () => {
    for (let seed = 1; seed <= 10; seed += 1) {
      const picked = pickDistractors(kind('go', 'verb'), [...nouns, ...verbs], seeded(seed));
      expect(picked.every((other) => other.partOfSpeech === 'verb')).toBe(true);
    }
  });

  it('fills with other kinds when there are too few of the same', () => {
    const picked = pickDistractors(kind('go', 'verb'), [...nouns, verbs[0]!], seeded(2));
    expect(picked).toHaveLength(3);
    expect(picked[0]!.id).toBe('v1');
  });

  it('keeps some of every kind in a session pool, in pack order, without the words being asked', () => {
    const pool = distractorPool([...nouns, ...verbs], new Set(['n1']), 2);
    expect(pool.map((word) => word.id)).toEqual(['n2', 'n3', 'v1', 'v2']);
  });
});

describe('planChoiceOptions', () => {
  it('shows the right option once among up to three others, with the text the game asks for', () => {
    const options = planChoiceOptions(word, others, shownTranslation, seeded(3));
    expect(options).toHaveLength(4);
    expect(options.filter((option) => option.wordId === 'save')).toEqual([
      { wordId: 'save', text: 'guardar' },
    ]);
    const texts = options.map((option) => option.text.trim().toLowerCase());
    expect(new Set(texts).size).toBe(texts.length);
  });

  it('is just the right option when there are no other words', () => {
    expect(planChoiceOptions(word, [], (w) => w.term)).toEqual([{ wordId: 'save', text: 'save' }]);
  });
});

describe('choiceStatus', () => {
  const options = planChoiceOptions(word, others, shownTranslation, seeded(3));
  const right = options.find((option) => option.wordId === 'save');
  const [wrong, other] = options.filter((option) => option.wordId !== 'save');

  it('leaves every tile open before the learner answers', () => {
    expect(options.map((option) => choiceStatus('save', option, null))).toEqual(['idle', 'idle', 'idle', 'idle']);
  });

  it('marks a right answer, and reveals the right tile after a wrong one while the rest dim', () => {
    if (!right) throw new Error('The right option is always shown.');
    expect(choiceStatus('save', right, 'save')).toBe('correct');
    expect(choiceStatus('save', wrong, 'save')).toBe('disabled');
    expect(choiceStatus('save', right, wrong.wordId)).toBe('correct');
    expect(choiceStatus('save', wrong, wrong.wordId)).toBe('wrong');
    expect(choiceStatus('save', other, wrong.wordId)).toBe('disabled');
  });
});
