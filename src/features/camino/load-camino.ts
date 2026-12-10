import { wordState } from '@/core/learning';
import { ZONE_COUNT, buildPath, doneNodeIds } from '@/core/path';
import type { WordLevels } from '@/core/path';
import { loadIntroducedWordIds } from '@/data/learned-words';
import { loadPackKeys } from '@/data/part-unlock-repository';
import { listCards } from '@/data/review-repository';
import { listFailedPartIds } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { listPackLanguages } from '@/data/word-repository';

import { buildCamino } from './camino-model';
import type { Camino, PartFacts } from './camino-model';

/**
 * The Camino as it is now, for the first installed pack that has groups (null when none has). Placed parts count as
 * placed unless their placement checks failed, as the planner reads them, so the screen and "Empezar" agree.
 */
export async function loadCamino(db: SqlDatabase): Promise<Camino | null> {
  const [failed, cards] = await Promise.all([listFailedPartIds(db), listCards(db)]);
  for (const { packId } of await listPackLanguages(db)) {
    const [{ groups, state, learned }, introduced] = await Promise.all([loadPackKeys(db, packId), loadIntroducedWordIds(db, packId)]);
    if (groups.length === 0) continue;
    const nodes = buildPath(groups);
    const placed = new Set([...state.placedPartIds].filter((partId) => !failed.has(partId)));
    const done = doneNodeIds(nodes, { introducedWordIds: introduced, placedPartIds: placed });
    const parts = new Map<string, PartFacts>(
      groups.flatMap((group) =>
        group.parts.map((part, index) => [part.id, { groupTitle: group.title, number: index + 1, color: group.color, wordIds: part.wordIds }] as const),
      ),
    );
    const states = new Map([...cards].map(([wordId, card]) => [wordId, wordState(card)] as const));
    const reached = (...of: string[]) => new Set([...states].filter(([, state]) => of.includes(state)).map(([wordId]) => wordId));
    const levels: WordLevels = { learned, familiar: reached('familiar', 'mastered'), mastered: reached('mastered') };
    return buildCamino(nodes, done, placed, parts, levels, ZONE_COUNT);
  }
  return null;
}
