import { isValidElement } from 'react';

import type { StoredWord } from '@/data/word-repository';

import type { MeaningRound } from './choose-meaning/round';
import type { BoardProps } from './game';

import { pickGame } from './plan-round';
import { GAMES, LISTENING_EXERCISES } from './registry';
import { testItem, testWord } from './test-words';

// Importing the registry loads every board, and Jest has no audio module.
jest.mock('expo-audio', () => ({ useAudioPlayer: jest.fn(), useAudioPlayerStatus: jest.fn() }));

describe('the game registry', () => {
  const plain = testWord('jacket');
  const withExample = { ...plain, example: 'She wears a jacket.', exampleTranslation: 'Ella lleva una chaqueta.' };
  const gameFor = (word: StoredWord, kind: 'new' | 'review' | 'check', retry = false, graduated = false) =>
    pickGame(GAMES, testItem(word.id, kind, retry), word, {
      graduated,
      // A word being reviewed has been answered before.
      lastAnswer: kind === 'review' ? { exerciseType: 'word-match', correct: true, hintsUsed: 0 } : null,
      lastHeard: null,
    }).exerciseType;
  /** The game for a round of a new word, which has never been answered. */
  const roundGame = (word: StoredWord, round: 1 | 2 | 3) =>
    pickGame(GAMES, testItem(word.id, 'new', false, round), word, { graduated: false, lastAnswer: null, lastHeard: null })
      .exerciseType;

  it('shows new words and retries through Elige el significado', () => {
    expect(gameFor(plain, 'new')).toBe('choose-meaning');
    expect(gameFor(withExample, 'review', true)).toBe('choose-meaning');
  });

  it('asks a new word to be recognised, then met in a sentence, then typed', () => {
    expect([1, 2, 3].map((round) => roundGame(withExample, round as 1 | 2 | 3))).toEqual([
      'choose-meaning',
      'complete-sentence',
      'type-word',
    ]);
  });

  it('asks a new word with no sentence to be heard in round 2, and falls back to Word Match without a recording', () => {
    const recorded = { ...plain, audio: 'jacket.mp3' };
    expect(roundGame(recorded, 2)).toBe('listen-choose');
    expect(roundGame({ ...recorded, ...withExample }, 2)).toBe('complete-sentence');
    expect(roundGame(plain, 2)).toBe('word-match');
    expect(roundGame(plain, 3)).toBe('type-word');
  });

  it('checks a word with its own exercise type, and retries it like any missed word', () => {
    expect(gameFor(withExample, 'check')).toBe('quick-check');
    expect(gameFor(withExample, 'check', true)).toBe('choose-meaning');
  });

  it('plays the word by itself in a quick check, which has no card before it, and never in Elige el significado', () => {
    const others = ['abrigo', 'camisa', 'zapato'].map((text) => testWord(text));
    const playsOnStart = (exerciseType: string) => {
      const game = GAMES.find((candidate) => candidate.exerciseType === exerciseType);
      if (game === undefined) throw new Error(`No game ${exerciseType}.`);
      const round = game.plan([plain], others, { fontScale: 1, allWords: [plain, ...others] });
      const element = round.render({ onResult: jest.fn(), onComplete: jest.fn(), onCannotListen: jest.fn(), autoplayAudio: true });
      if (!isValidElement<BoardProps<MeaningRound>>(element)) throw new Error('A round renders one board element.');
      return element.props.round.playsWordOnStart;
    };
    expect(playsOnStart('quick-check')).toBe(true);
    expect(playsOnStart('choose-meaning')).toBe(false);
  });

  it('reviews a word through Completa la frase when its example holds the word, and through Word Match otherwise', () => {
    expect(gameFor(withExample, 'review')).toBe('complete-sentence');
    expect(gameFor(plain, 'review')).toBe('word-match');
    expect(gameFor({ ...withExample, example: 'She wore a coat.' }, 'review')).toBe('word-match');
  });

  it('asks a word still being learned by its definition, taking turns with the other reviews', () => {
    const defined = { ...withExample, definition: 'Prenda que abriga' };
    const after = (exerciseType: string, graduated = false) =>
      pickGame(GAMES, testItem(defined.id, 'review'), defined, {
        graduated,
        lastAnswer: { exerciseType, correct: true, hintsUsed: 0 },
        lastHeard: null,
      }).exerciseType;
    expect(after('choose-meaning')).toBe('definition-choose');
    expect(after('definition-choose')).toBe('complete-sentence');
    expect(after('choose-meaning', true)).toBe('type-word');
    expect(gameFor(defined, 'new')).toBe('choose-meaning');
    expect(gameFor(defined, 'review', true)).toBe('choose-meaning');
  });

  it('builds the sentence of a checked example after a right Completa la frase, and fills the blank otherwise', () => {
    const checked = { ...withExample, exampleOrder: 'one' as const };
    const after = (word: StoredWord, exerciseType: string, correct = true) =>
      pickGame(GAMES, testItem(word.id, 'review'), word, {
        graduated: false,
        lastAnswer: { exerciseType, correct, hintsUsed: 0 },
        lastHeard: null,
      }).exerciseType;
    expect(after(checked, 'complete-sentence')).toBe('build-sentence');
    expect(after(checked, 'complete-sentence', false)).toBe('complete-sentence');
    expect(after(checked, 'build-sentence')).toBe('complete-sentence');
    expect(after({ ...checked, exampleOrder: 'free' }, 'complete-sentence')).toBe('complete-sentence');
    expect(after({ ...checked, exampleOrder: null }, 'complete-sentence')).toBe('complete-sentence');
    expect(after({ ...checked, example: 'She wears.' }, 'complete-sentence')).toBe('word-match');
    expect(gameFor(checked, 'new')).toBe('choose-meaning');
    expect(gameFor(checked, 'review', true)).toBe('choose-meaning');
  });

  it('gives every game a distinct exercise type, because it is stored on every event', () => {
    const types = GAMES.map((game) => game.exerciseType);
    expect(new Set(types).size).toBe(types.length);
  });

  it('has a graduated word typed on review, never on a retry', () => {
    expect(gameFor(withExample, 'review', false, true)).toBe('type-word');
    expect(gameFor(plain, 'review', true, true)).toBe('choose-meaning');
  });

  it('plays a word only after it was last written correctly without a hint, then asks to write it again', () => {
    const spoken: StoredWord = { ...plain, audio: 'audio/jacket.word.m4a' };
    const typed = { exerciseType: 'type-word', correct: true, hintsUsed: 0 };
    const after = (lastAnswer: typeof typed, word = spoken, graduated = true, lastHeard: string | null = null) =>
      pickGame(GAMES, testItem(word.id, 'review'), word, { graduated, lastAnswer, lastHeard }).exerciseType;
    expect(after(typed)).toBe('listen-choose');
    expect(after({ ...typed, hintsUsed: 1 })).toBe('type-word');
    expect(after({ ...typed, correct: false })).toBe('type-word');
    expect(after({ ...typed, exerciseType: 'listen-choose' })).toBe('type-word');
    expect(after({ ...typed, exerciseType: 'listen-type' })).toBe('type-word');
    expect(after(typed, plain)).toBe('type-word');
    expect(after(typed, spoken, false)).toBe('word-match');
  });

  it('takes turns between choosing and typing what is heard', () => {
    const spoken: StoredWord = { ...plain, audio: 'audio/jacket.word.m4a' };
    const heard = (lastHeard: string | null) =>
      pickGame(GAMES, testItem(spoken.id, 'review'), spoken, {
        graduated: true,
        lastAnswer: { exerciseType: 'type-word', correct: true, hintsUsed: 0 },
        lastHeard,
      }).exerciseType;
    expect([heard(null), heard('listen-choose'), heard('listen-type')]).toEqual(['listen-choose', 'listen-type', 'listen-choose']);
    expect(LISTENING_EXERCISES).toEqual(['listen-type', 'listen-choose']);
  });

  it('lets only typing, where the word is produced from memory, earn Easy', () => {
    const production = GAMES.filter((game) => game.recallKind === 'production').map((game) => game.exerciseType);
    expect(production).toEqual(['listen-type', 'type-word']);
  });
});
