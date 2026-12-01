// The spend-a-key list (design/DESIGN.md §9, "Spending a key"): what can be opened now, one part marked "Recomendado".

import { openableParts, recommendedPart, usableFreePicks } from '@/core/keys';
import type { OpenablePart, PartProgress } from '@/core/keys';
import type { SqlDatabase } from '@/data/sql-database';

import { loadSkyPacks } from '../constellation/load-installed-packs';
import type { InstalledPack } from '../constellation/load-installed-packs';

export interface KeyListItem extends OpenablePart {
  packId: string;
  packVersion: number;
  groupId: string;
  /** Both in the learner's language; the subtitle is null for a pack installed before groups had one. */
  groupTitle: string;
  subtitle: string | null;
  /** Keys of the group's look, as its pack names them. */
  color: string | null;
  icon: string | null;
  /** The part's place in its group, from 1. */
  number: number;
  recommended: boolean;
}

/** An open part on its way to a key: its learned words out of those it needs, and those waiting for another day. */
export interface NextKey extends PartProgress {
  groupId: string;
  partId: string;
  groupTitle: string;
  color: string | null;
  icon: string | null;
  number: number;
}

export interface KeyList {
  keys: number;
  /** Keys ever earned: the finished parts. Never goes down, so it can tell a key not yet looked at. */
  earned: number;
  /** Every open part not finished, the closest to a key first: empty when no more keys can be earned. */
  onTheWay: NextKey[];
  /** The part closest to a key, or null when none is on its way. */
  next: NextKey | null;
  /** Free picks left that something in the list can use. */
  freePicks: number;
  /** The recommended part first, so it is in view, then the rest in the pack's order. */
  items: KeyListItem[];
}

function onTheWayOf(packs: readonly InstalledPack[]): NextKey[] {
  const parts = packs.flatMap(({ groups, state }) =>
    !state.canEarnKey
      ? []
      : groups.flatMap((group) =>
          group.parts.flatMap((part, index): NextKey[] => {
            const progress = state.progress.get(part.id);
            if (progress === undefined || state.finishedPartIds.has(part.id)) return [];
            return [
              {
                groupId: group.id,
                partId: part.id,
                groupTitle: group.title,
                color: group.color,
                icon: group.icon,
                number: index + 1,
                ...progress,
              },
            ];
          }),
        ),
  );
  // Fewest words still to learn first; the pack's order breaks a tie (the sort is stable).
  return parts.sort((a, b) => a.needed - a.done - (b.needed - b.done));
}

/** The list over the packs of the sky's language. One part is recommended: the first pack's that has one. */
export function keyListOf(packs: readonly InstalledPack[]): KeyList {
  const recommended = packs.map(({ groups, state }) => recommendedPart(groups, state)).find((part) => part !== null);
  const items = packs.flatMap(({ packId, packVersion, groups, state }) =>
    openableParts(state).flatMap((openable): KeyListItem[] => {
      const group = groups.find((candidate) => candidate.parts.some((part) => part.id === openable.partId));
      if (group === undefined) return [];
      return [
        {
          ...openable,
          packId,
          packVersion,
          groupId: group.id,
          groupTitle: group.title,
          subtitle: group.subtitle,
          color: group.color,
          icon: group.icon,
          number: group.parts.findIndex((part) => part.id === openable.partId) + 1,
          recommended: openable.partId === recommended?.partId,
        },
      ];
    }),
  );
  const onTheWay = onTheWayOf(packs);
  return {
    keys: packs.reduce((sum, { state }) => sum + state.keys, 0),
    earned: packs.reduce((sum, { state }) => sum + state.finishedPartIds.size, 0),
    onTheWay,
    next: onTheWay[0] ?? null,
    freePicks: packs.reduce((sum, { state }) => sum + usableFreePicks(state), 0),
    items: [...items.filter((item) => item.recommended), ...items.filter((item) => !item.recommended)],
  };
}

/** The list as it is in the database right now. */
export async function loadKeyList(db: SqlDatabase): Promise<KeyList> {
  return keyListOf((await loadSkyPacks(db))?.packs ?? []);
}
