import type { PathNode } from '@/core/path';

import type { TitledGroup } from './part-unlock-repository';
import { loadFirstPackPath } from './session-candidates';
import type { SqlDatabase } from './sql-database';

// Where the learner is on the path (docs/path-without-keys.md), read from their answers, their sessions and the placement.

/** The next node and the groups it belongs to, for the first installed pack that has groups. Null when none has. */
export async function loadPathPosition(db: SqlDatabase): Promise<{ nextNode: PathNode | null; groups: TitledGroup[] } | null> {
  const path = await loadFirstPackPath(db);
  return path === null ? null : { nextNode: path.nextNode, groups: path.groups };
}
