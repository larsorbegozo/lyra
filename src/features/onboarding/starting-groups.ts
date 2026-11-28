import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { FREE_PICKS } from '@/core/keys';
import { openStarterParts } from '@/data/part-unlock-repository';
import { loadStartingGroupIds } from '@/data/settings-repository';
import type { SqlDatabase } from '@/data/sql-database';
import { getWordGroup } from '@/data/word-repository';

/** How many groups a new learner starts with: one per free pick, or every group of a smaller pack. */
export const startingGroupCount = (groups: number): number => Math.min(FREE_PICKS, groups);

/** Adds the group to the choice, or takes it out. A full choice takes no more: the caller says why. */
export function toggleGroup(chosen: readonly string[], groupId: string, count: number): string[] | 'full' {
  if (chosen.includes(groupId)) return chosen.filter((id) => id !== groupId);
  return chosen.length >= count ? 'full' : [...chosen, groupId];
}

/**
 * The groups step's choice: what is chosen, why the last press did nothing (`hint`), and `confirm`, which says whether
 * the choice is complete and, when it is not, why.
 */
export function useGroupChoice(groupCount: number, initial: readonly string[]) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<readonly string[]>(initial);
  const [hint, setHint] = useState<string | null>(null);
  const toggle = (groupId: string) => {
    const next = toggleGroup(chosen, groupId, groupCount);
    setHint(next === 'full' ? t('onboarding.groupsFull', { count: groupCount }) : null);
    if (next !== 'full') setChosen(next);
  };
  const confirm = (): boolean => {
    const complete = chosen.length >= groupCount;
    setHint(complete ? null : t('onboarding.groupsTooFew', { count: groupCount }));
    return complete;
  };
  /** Drops from the choice what is no longer offered. */
  const keepOnly = (offered: readonly string[]) => setChosen((current) => current.filter((id) => offered.includes(id)));
  return { chosen, hint, toggle, confirm, keepOnly };
}

/**
 * Opens the first part of each group chosen in onboarding, from the draft saved there. Called as the first session is
 * about to start; harmless to call again (`openStarterParts` does nothing once the learner has chosen).
 */
export async function openStartingGroups(db: SqlDatabase, now: Date): Promise<void> {
  const groupIds = await loadStartingGroupIds(db);
  const first = groupIds?.[0];
  const group = first === undefined ? null : await getWordGroup(db, first);
  if (groupIds === null || group === null) return;
  await openStarterParts(db, { packId: group.packId, packVersion: group.packVersion, groupIds }, now);
}
