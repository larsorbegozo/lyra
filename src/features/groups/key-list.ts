// The spend-a-key list (design/DESIGN.md §9, "Spending a key"): what can be opened now, one part marked "Recomendado".

import { openableParts, recommendedPart } from '@/core/keys';
import type { OpenablePart } from '@/core/keys';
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
  /** The part's place in its group, from 1. */
  number: number;
  recommended: boolean;
}

export interface KeyList {
  keys: number;
  /** Free picks left that something in the list can use. */
  freePicks: number;
  /** The recommended part first, so it is in view, then the rest in the pack's order. */
  items: KeyListItem[];
}

/** The list over the packs of the sky's language. Only one part is recommended: the first pack's that has one. */
export function keyListOf(packs: readonly InstalledPack[]): KeyList {
  const items = packs.flatMap((pack) => {
    const recommended = recommendedPart(pack.groups, pack.state)?.partId;
    return openableParts(pack.state).flatMap((openable): KeyListItem[] => {
      const group = pack.groups.find((candidate) => candidate.parts.some((part) => part.id === openable.partId));
      if (group === undefined) return [];
      return [
        {
          ...openable,
          packId: pack.packId,
          packVersion: pack.packVersion,
          groupId: group.id,
          groupTitle: group.title,
          subtitle: group.subtitle,
          number: group.parts.findIndex((part) => part.id === openable.partId) + 1,
          recommended: openable.partId === recommended,
        },
      ];
    });
  });
  const first = items.find((item) => item.recommended);
  const marked = items.map((item) => ({
    ...item,
    recommended: item === first,
  }));
  return {
    keys: packs.reduce((sum, { state }) => sum + state.keys, 0),
    freePicks: packs.reduce(
      (sum, { state }) =>
        sum + Math.min(state.freePicks, openableParts(state).filter(({ source }) => source === 'starter').length),
      0,
    ),
    items: [...marked.filter((item) => item.recommended), ...marked.filter((item) => !item.recommended)],
  };
}

/** The list as it is in the database right now. */
export async function loadKeyList(db: SqlDatabase): Promise<KeyList> {
  return keyListOf((await loadSkyPacks(db))?.packs ?? []);
}
