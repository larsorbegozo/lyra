import { useCallback } from 'react';

import type { PathNode } from '@/core/path';
import { loadPathPosition } from '@/data/path-position';
import type { TitledGroup } from '@/data/part-unlock-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import type { Loaded } from '@/features/data-loading/use-focus-load';

/** What Home says about the path (docs/path-without-keys.md): the next step, a review, or that the path is done. */
export type HomePath =
  | { kind: 'step'; groupTitle: string; part: number; step: number; steps: number; zone: number }
  | { kind: 'review' }
  | { kind: 'done' };

/** The next node in words' terms: the group, its part's number there, the step's place in the part and the zone, from 1. */
export function homePathOf(nextNode: PathNode | null, groups: readonly TitledGroup[]): HomePath | null {
  if (nextNode === null) return { kind: 'done' };
  if (nextNode.kind === 'review') return { kind: 'review' };
  const group = groups.find((candidate) => candidate.parts.some((part) => part.id === nextNode.partId));
  if (group === undefined) return null;
  return {
    kind: 'step',
    groupTitle: group.title,
    part: group.parts.findIndex((part) => part.id === nextNode.partId) + 1,
    step: nextNode.stepIndex + 1,
    steps: nextNode.stepCount,
    zone: nextNode.zone + 1,
  };
}

/** The path's next node, read each time Home comes into view. Null while no pack with groups is installed. */
export function useHomePath(db: SqlDatabase): Loaded<HomePath | null> {
  const load = useCallback(async () => {
    const position = await loadPathPosition(db);
    return position === null ? null : homePathOf(position.nextNode, position.groups);
  }, [db]);
  return useFocusLoad(load, 'The next step');
}
