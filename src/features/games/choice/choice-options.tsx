import { AnswerGrid } from '@/ui/answer-grid';

import { choiceStatus } from './choice';
import type { ChoiceOption } from './choice';
import { OptionTile } from './option-tile';

interface ChoiceOptionsProps {
  options: readonly ChoiceOption[];
  correctWordId: string;
  chosen: string | null;
  onChoose: (optionWordId: string) => void;
}

/** The answer tiles of a pick-one game. */
export function ChoiceOptions({ options, correctWordId, chosen, onChoose }: ChoiceOptionsProps) {
  return (
    <AnswerGrid>
      {options.map((option) => (
        <OptionTile
          key={option.wordId}
          text={option.text}
          status={choiceStatus(correctWordId, option, chosen)}
          onPress={() => onChoose(option.wordId)}
        />
      ))}
    </AnswerGrid>
  );
}
