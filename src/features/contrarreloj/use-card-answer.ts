import { useEffect, useRef, useState } from 'react';

import { giveFeedback } from '@/ui/feedback';
import { duration } from '@/ui/theme';

import { clock } from '../games/clock';
import type { BoardProps } from '../games/game';

/** What every card of a run is given: where to report answers and how to ask for the next card. */
export type CardProps = Pick<BoardProps<unknown>, 'onAnswer' | 'onComplete'>;

/**
 * The state of a one-word card of a run: the first answer counts, it is felt and heard, and the next card follows by
 * itself, sooner after a right answer than after a wrong one (design/DESIGN.md §14, Contrarreloj).
 */
export function useCardAnswer<Value>(wordId: string, { onAnswer, onComplete }: CardProps) {
  const [shownAt] = useState(clock);
  const [given, setGiven] = useState<{ value: Value; correct: boolean } | null>(null);
  const next = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(next.current), []);

  const answer = (value: Value, correct: boolean) => {
    if (given !== null) return;
    setGiven({ value, correct });
    giveFeedback(correct ? 'correct' : 'wrong');
    onAnswer({ wordId, correct, hintsUsed: 0, responseTimeMs: clock() - shownAt });
    next.current = setTimeout(onComplete, correct ? duration.answerRight : duration.answerWrong);
  };

  return { given, answer };
}
