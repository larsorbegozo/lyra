import { defineGame } from '../game';
import { DefinitionChooseBoard } from './definition-choose-board';
import { planDefinitionRound } from './round';
import type { DefinitionRound } from './round';

const EXERCISE_TYPE = 'definition-choose';

/**
 * Elige la palabra (design/DESIGN.md §14): recognition from a definition, one word per round. It reviews words still
 * being learned that have a definition, unless their latest answer was this game, so it takes turns with Completa la
 * frase and Word Match.
 */
export const definitionChoose = defineGame<DefinitionRound>({
  exerciseType: EXERCISE_TYPE,
  recallKind: 'recognition',
  roles: ['review'],
  accepts: (word, { graduated, lastAnswer }) =>
    word.definition !== null && !graduated && lastAnswer?.exerciseType !== EXERCISE_TYPE,
  roundSize: () => 1,
  planRound: ([word], others) => planDefinitionRound(word, others),
  Board: DefinitionChooseBoard,
});
