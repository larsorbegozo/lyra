import { wordState } from '@/core/learning';
import { ZONE_COUNT } from '@/core/path';
import type { WordLevels } from '@/core/path';
import { listCards } from '@/data/review-repository';
import { loadFirstPackPath } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';

import { buildCamino } from './camino-model';
import type { Camino, PartFacts } from './camino-model';

/**
 * The Camino as it is now, for the first installed pack that has groups (null when none has). It reads progress through
 * `loadFirstPackPath`, as the planner does, so the screen and "Empezar" agree.
 */
export async function loadCamino(db: SqlDatabase): Promise<Camino | null> {
  const [path, cards] = await Promise.all([loadFirstPackPath(db), listCards(db)]);
  if (path === null) return null;
  const { groups, learned, nodes, placed, done } = path;
  const parts = new Map<string, PartFacts>(
    groups.flatMap((group) =>
      group.parts.map((part, index) => [part.id, { groupTitle: group.title, number: index + 1, color: group.color, icon: group.icon, wordIds: part.wordIds }] as const),
    ),
  );
  const states = new Map([...cards].map(([wordId, card]) => [wordId, wordState(card)] as const));
  const reached = (...of: string[]) => new Set([...states].filter(([, state]) => of.includes(state)).map(([wordId]) => wordId));
  const levels: WordLevels = { learned, familiar: reached('familiar', 'mastered'), mastered: reached('mastered') };
  return buildCamino(nodes, done, placed, parts, levels, ZONE_COUNT);
}
