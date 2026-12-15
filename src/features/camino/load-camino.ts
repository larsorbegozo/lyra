import { wordState } from '@/core/learning';
import { ZONE_COUNT, crossroads, masteryStars } from '@/core/path';
import type { WordLevels } from '@/core/path';
import { listCards } from '@/data/review-repository';
import { groupIdInPack } from '@/data/import-pack';
import { loadFirstPackPath } from '@/data/session-candidates';
import type { SqlDatabase } from '@/data/sql-database';
import { getWords } from '@/data/word-repository';

import { buildCamino } from './camino-model';
import type { Camino, PartFacts } from './camino-model';

/**
 * The path of the first installed pack that has groups (null when none has), with what the screens say about its parts.
 * It reads progress through `loadFirstPackPath`, as the planner does, so the screen and "Empezar" agree.
 */
async function loadPath(db: SqlDatabase) {
  const [path, cards] = await Promise.all([loadFirstPackPath(db), listCards(db)]);
  if (path === null) return null;
  const { groups, learned, nodes, placed, done, introducedAt } = path;
  const parts = new Map<string, PartFacts>(
    groups.flatMap((group) =>
      group.parts.map((part, index) => [part.id, { groupId: groupIdInPack(group.id), groupTitle: group.title, number: index + 1, icon: group.icon, wordIds: part.wordIds }] as const),
    ),
  );
  const states = new Map([...cards].map(([wordId, card]) => [wordId, wordState(card)] as const));
  const reached = (...of: string[]) => new Set([...states].filter(([, state]) => of.includes(state)).map(([wordId]) => wordId));
  const levels: WordLevels = { learned, familiar: reached('familiar', 'mastered'), mastered: reached('mastered') };
  const fork = crossroads(groups, nodes, done, { introducedAt, placedPartIds: placed });
  return { nodes, done, placed, parts, levels, fork };
}

/** The Camino as it is now. `forkFrom` is the part whose completion the path forks at, when it does. */
export async function loadCamino(db: SqlDatabase): Promise<(Camino & { forkFrom: string | null }) | null> {
  const path = await loadPath(db);
  if (path === null) return null;
  const { nodes, done, placed, parts, fork } = path;
  return { ...buildCamino(nodes, done, placed, parts, ZONE_COUNT), forkFrom: fork?.completedPartId ?? null };
}

export interface PartDone {
  groupTitle: string;
  number: number;
  stars: 0 | 1 | 2 | 3;
  words: { id: string; term: string; translation: string }[];
  /** The parts the learner can go on with, the line's own first; empty when the path does not fork at this part. */
  ways: { partId: string; groupTitle: string; number: number }[];
}

/** What the sheet of a completed part shows, or null when the path has no such part. */
export async function loadPartDone(db: SqlDatabase, partId: string): Promise<PartDone | null> {
  const path = await loadPath(db);
  const part = path?.parts.get(partId);
  if (path === null || part === undefined) return null;
  const words = await getWords(db, part.wordIds);
  const ways = path.fork?.completedPartId === partId ? path.fork.partIds : [];
  return {
    groupTitle: part.groupTitle,
    number: part.number,
    stars: masteryStars(part.wordIds, path.levels),
    words: part.wordIds.flatMap((id) => {
      const word = words.get(id);
      return word === undefined ? [] : [{ id, term: word.citationForm ?? word.term, translation: word.translations[0] ?? '' }];
    }),
    ways: ways.flatMap((id) => {
      const facts = path.parts.get(id);
      return facts === undefined ? [] : [{ partId: id, groupTitle: facts.groupTitle, number: facts.number }];
    }),
  };
}
