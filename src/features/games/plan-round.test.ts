import { isValidElement } from 'react';

import type { GameResult } from '@/core/learning';
import { recordAnswer, startSession } from '@/core/session';
import type { WordProgress } from '@/data/review-repository';
import type { StoredWord } from '@/data/word-repository';

import { defineGame } from './game';
import type { BoardAnswer, BoardProps, ItemRole } from './game';
import { pickGame, planRound } from './plan-round';
import { dictionary, testItem, testWord } from './test-words';

interface FakeRound {
  words: readonly string[];
  others: readonly string[];
}
const FakeBoard = (_props: BoardProps<FakeRound>) => null;

/** A game that takes up to `size` words, for the roles given, and only words the filter accepts. */
const fakeGame = (
  exerciseType: string,
  roles: ItemRole[],
  size: number,
  accepts: (word: StoredWord, progress: WordProgress) => boolean = () => true,
) =>
  defineGame<FakeRound>({
    exerciseType,
    recallKind: 'recognition',
    roles,
    accepts,
    roundSize: () => size,
    planRound: (words, others) => ({ words: words.map((w) => w.id), others: others.map((w) => w.id) }),
    Board: FakeBoard,
  });

const ids = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'];
const words = dictionary(ids.map((id) => testWord(id)));
const context = { fontScale: 1, progress: new Map<string, WordProgress>(), allWords: [] };
const graduated: WordProgress = { graduated: true, lastAnswer: null, lastHeard: null };

/** The props the round hands its board, for checking what a board's answer turns into. */
function boardProps(round: ReturnType<typeof planRound>['round'], onResult: (result: GameResult) => void) {
  const element = round.render({
    onResult,
    onComplete: () => undefined,
    onCannotListen: () => undefined,
    autoplayAudio: true,
  });
  if (!isValidElement<BoardProps<FakeRound>>(element)) throw new Error('A round renders one board element.');
  return element.props;
}

describe('pickGame', () => {
  const easy = fakeGame('easy', ['retry'], 3);
  const choice = fakeGame('choice', ['new-recognize', 'review', 'retry'], 3, (word) => word.term !== 'w2');
  const fallback = fakeGame('fallback', ['new-recognize', 'review', 'retry'], 3);
  const games = [easy, choice, fallback];

  it('takes the first game, in registry order, used for the item role', () => {
    expect(pickGame(games, testItem('w1', 'new'), testWord('w1')).exerciseType).toBe('choice');
    expect(pickGame(games, testItem('w1', 'review'), testWord('w1')).exerciseType).toBe('choice');
    expect(pickGame(games, testItem('w1', 'new', true), testWord('w1')).exerciseType).toBe('easy');
  });

  it('skips a game that cannot show the word', () => {
    expect(pickGame(games, testItem('w2', 'review'), testWord('w2')).exerciseType).toBe('fallback');
  });

  it('tells a game whether the word has left the learning phase', () => {
    const typing = fakeGame('typing', ['review'], 1, (_word, progress) => progress.graduated);
    const item = testItem('w1', 'review');
    expect(pickGame([typing, fallback], item, testWord('w1'), graduated).exerciseType).toBe('typing');
    expect(pickGame([typing, fallback], item, testWord('w1')).exerciseType).toBe('fallback');
  });

  it('refuses a word no game can show', () => {
    expect(() => pickGame([easy], testItem('w1', 'new'), testWord('w1'))).toThrow('No game can show "w1"');
  });
});

describe('planRound', () => {
  it('takes as many items from the head of the queue as the game says fit, and introduces new words not yet seen', () => {
    const session = startSession([testItem('w1', 'review'), ...ids.slice(1).map((id) => testItem(id))]);
    const plan = planRound([fakeGame('g', ['new-recognize', 'review'], 4)], session, words, [], new Set(['w2']), context);
    expect(plan.round.wordIds).toEqual(['w1', 'w2', 'w3', 'w4']);
    expect(plan.intro.map((w) => w.id)).toEqual(['w3', 'w4']);
  });

  it('ends a round where the next item needs a different game', () => {
    const session = startSession([testItem('w1'), testItem('w2', 'new', true), testItem('w3')]);
    const games = [fakeGame('retries', ['retry'], 5), fakeGame('main', ['new-recognize'], 5)];
    expect(planRound(games, session, words, [], new Set(), context).round.wordIds).toEqual(['w1']);
    const afterFirst = startSession(session.queue.slice(1));
    const retryRound = planRound(games, afterFirst, words, [], new Set(), context);
    expect([retryRound.round.exerciseType, retryRound.round.wordIds, retryRound.intro]).toEqual([
      'retries',
      ['w2'],
      [],
    ]);
  });

  it('always takes at least the head item, and never more than the run', () => {
    const session = startSession(ids.slice(0, 2).map((id) => testItem(id, 'review')));
    expect(planRound([fakeGame('g', ['review'], 0)], session, words, [], new Set(), context).round.wordIds).toEqual([
      'w1',
    ]);
    expect(planRound([fakeGame('g', ['review'], 9)], session, words, [], new Set(), context).round.wordIds).toEqual([
      'w1',
      'w2',
    ]);
  });

  it('hands the game the other words without any word of the round', () => {
    const session = startSession([testItem('w1', 'review')]);
    const others = [testWord('w1'), testWord('f1')];
    const plan = planRound([fakeGame('g', ['review'], 3)], session, words, others, new Set(), context);
    expect(boardProps(plan.round, () => undefined).round.others).toEqual(['f1']);
  });

  it('ends a round at a word that has not left the learning phase', () => {
    const games = [fakeGame('typing', ['review'], 5, (_word, progress) => progress.graduated), fakeGame('main', ['review'], 5)];
    const session = startSession(ids.slice(0, 3).map((id) => testItem(id, 'review')));
    const plan = planRound(games, session, words, [], new Set(), {
      ...context,
      progress: new Map([
        ['w1', graduated],
        ['w2', graduated],
      ]),
    });
    expect([plan.round.exerciseType, plan.round.wordIds]).toEqual(['typing', ['w1', 'w2']]);
  });

  it('refuses a queued word that was not loaded', () => {
    const session = startSession([testItem('missing')]);
    expect(() => planRound([fakeGame('g', ['new-recognize'], 3)], session, words, [], new Set(), context)).toThrow('not loaded');
  });
});

describe('defineGame', () => {
  const session = startSession([testItem('w1', 'review')]);
  const answer: BoardAnswer = { wordId: 'w1', correct: true, hintsUsed: 0, responseTimeMs: 900 };

  it('stamps every answer with the game exercise type and recall kind', () => {
    const plan = planRound([fakeGame('stamped', ['review'], 3)], session, words, [], new Set(), context);
    const results: GameResult[] = [];
    boardProps(plan.round, (result) => results.push(result)).onAnswer(answer);
    expect(results).toEqual([{ ...answer, exerciseType: 'stamped', recallKind: 'recognition' }]);
  });

  it('refuses an answer for a word the round does not rate', () => {
    const plan = planRound([fakeGame('g', ['review'], 3)], session, words, [testWord('f1')], new Set(), context);
    expect(() => boardProps(plan.round, () => undefined).onAnswer({ ...answer, wordId: 'f1' })).toThrow(
      'does not rate',
    );
  });
});

describe('planRound with checks', () => {
  const games = [fakeGame('g', ['new-recognize', 'check', 'retry'], 1)];
  const session = startSession([testItem('w1', 'check'), testItem('w2', 'check')]);

  it('asks a check without introducing its word', () => {
    const plan = planRound(games, session, words, [], new Set(), context);
    expect(plan.round.wordIds).toEqual(['w1']);
    expect(plan.intro).toEqual([]);
  });

  it('teaches a missed check before the next round, once', () => {
    const { state } = recordAnswer(session, 'w1', false);
    expect(planRound(games, state, words, [], new Set(), context).intro.map((word) => word.id)).toEqual(['w1']);
    expect(planRound(games, state, words, [], new Set(['w1']), context).intro).toEqual([]);
  });

  it('still introduces the new words of a round, after any missed check', () => {
    const mixed = startSession([testItem('w1', 'check'), testItem('w2', 'new'), testItem('w3', 'new')]);
    const { state } = recordAnswer(mixed, 'w1', false);
    expect(planRound(games, state, words, [], new Set(), context).intro.map((word) => word.id)).toEqual(['w1', 'w2']);
  });

  it('shows no card for a review that was missed', () => {
    const { state } = recordAnswer(startSession([testItem('w1', 'review')]), 'w1', false);
    expect(planRound([fakeGame('g', ['review', 'retry'], 1)], state, words, [], new Set(), context).intro).toEqual([]);
  });
});
