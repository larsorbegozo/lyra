import { QUICK_CHECK_EXERCISE } from '@/data/session-candidates';
import { GAMES } from '@/features/games/registry';

/** The games quests count: the quick check is a placed learner's test of a word, not a game they play. */
export const QUEST_GAMES = GAMES.map((game) => game.exerciseType).filter((type) => type !== QUICK_CHECK_EXERCISE);
