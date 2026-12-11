import type { WordState } from '@/core/learning';
import { listCards } from '@/data/review-repository';
import { loadCheckWordIds } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { listAllWords } from '@/data/word-repository';

import { buildEntries } from '../vocabulary/word-entries';

/** The state of every installed word as the database has it right now, which the results compare before and after a session. */
export async function loadWordStates(db: SqlDatabase, now: Date): Promise<ReadonlyMap<string, WordState>> {
  const [words, cards, checks] = await Promise.all([listAllWords(db), listCards(db), loadCheckWordIds(db)]);
  return new Map(buildEntries(words, cards, now, checks).map(({ word, state }) => [word.id, state]));
}
