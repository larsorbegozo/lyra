// The card each format shows next, and how many of the run's words it takes.

import type { ReactElement } from 'react';

import type { BoardProps } from '../games/game';
import { planWordMatchRound, wordMatchRoundSize } from '../games/word-match/game';
import { pairsPerRound } from '../games/word-match/round';
import { WordMatchBoard } from '../games/word-match/word-match-board';
import { ChooseCard } from './choose-card';
import type { RunFormatId } from './formats';
import { chooseQuestion, wordAt, yesNoQuestion } from './question';
import type { RunWords } from './run-data';
import { YesNoCard } from './yes-no-card';

export interface Card {
  /** The words it takes from the run's order. */
  size: number;
  render: (props: Pick<BoardProps<unknown>, 'onAnswer' | 'onComplete'>) => ReactElement;
}

interface CardContext {
  seed: string;
  words: RunWords;
  /** How many of the run's words came before this card. */
  position: number;
  /** The system font scale: larger text, fewer pairs. */
  fontScale: number;
}

export const planCard: Record<RunFormatId, (context: CardContext) => Card> = {
  'yes-no': ({ seed, words: { words, others }, position }) => {
    const question = yesNoQuestion(seed, words, others, position);
    return { size: 1, render: (props) => <YesNoCard question={question} {...props} /> };
  },
  choose: ({ seed, words: { words, others }, position }) => {
    const question = chooseQuestion(seed, words, others, position);
    return { size: 1, render: (props) => <ChooseCard question={question} {...props} /> };
  },
  match: ({ seed, words: { words, others }, position, fontScale }) => {
    const next = Array.from({ length: pairsPerRound(fontScale, 0) }, (_, i) => wordAt(seed, words, position + i));
    // Never two tiles that read alike: the round stops before one, which also keeps a word from being on it twice.
    const size = wordMatchRoundSize(next, { fontScale, allWords: others });
    const round = planWordMatchRound(next.slice(0, size), others);
    return { size, render: (props) => <WordMatchBoard round={round} {...props} /> };
  },
};
