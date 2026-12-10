import type { PathNode } from '@/core/path';

import { loadPackKeys } from './part-unlock-repository';
import type { TitledGroup } from './part-unlock-repository';
import { loadIntroducedWordIds } from './learned-words';
import { listFailedPartIds, nextPathNode } from './session-candidates';
import type { SqlDatabase } from './sql-database';
import { listPackLanguages } from './word-repository';

// Where the learner is on the path (docs/path-without-keys.md), read from their answers and the placement.

/** The next node and the groups it belongs to, for the first installed pack that has groups. Null when none has. */
export async function loadPathPosition(db: SqlDatabase): Promise<{ nextNode: PathNode | null; groups: TitledGroup[] } | null> {
  const failed = await listFailedPartIds(db);
  for (const { packId } of await listPackLanguages(db)) {
    const [{ groups, state }, introduced] = await Promise.all([loadPackKeys(db, packId), loadIntroducedWordIds(db, packId)]);
    if (groups.length > 0) return { nextNode: nextPathNode(groups, state.placedPartIds, introduced, failed), groups };
  }
  return null;
}
