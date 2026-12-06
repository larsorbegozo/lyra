import type { ParseKeys } from 'i18next';

/** The name of each game as the learner knows it, by the exercise type stored on every event. */
const NAME_KEYS: ReadonlyMap<string, ParseKeys> = new Map<string, ParseKeys>([
  ['word-match', 'exercise.wordMatch'],
  ['choose-meaning', 'exercise.chooseMeaning'],
  ['complete-sentence', 'exercise.completeSentence'],
  ['definition-choose', 'exercise.definitionChoose'],
  ['build-sentence', 'exercise.buildSentence'],
  ['type-word', 'exercise.typeWord'],
  ['listen-choose', 'exercise.listenChoose'],
  ['listen-type', 'exercise.listenType'],
  ['placement-test', 'exercise.placementTest'],
  ['quick-check', 'exercise.quickCheck'],
  ['contrarreloj-yes-no', 'exercise.contrarrelojYesNo'],
  ['contrarreloj-choose', 'exercise.contrarrelojChoose'],
  ['contrarreloj-match', 'exercise.contrarrelojMatch'],
]);

/** The translation key of a game's name, or null for an exercise type this version does not know (an old or newer game). */
export const exerciseNameKey = (exerciseType: string): ParseKeys | null => NAME_KEYS.get(exerciseType) ?? null;
