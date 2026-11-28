import { FREE_PICKS } from '@/core/keys';
import { localDateOf } from '@/core/time/local-date';
import { getDeviceId } from '@/data/device';
import { newId } from '@/data/new-id';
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
 * Opens the first part of each group chosen in onboarding, from the draft saved there. Called as the first session is
 * about to start; harmless to call again (`openStarterParts` does nothing once the learner has chosen).
 */
export async function openStartingGroups(db: SqlDatabase, now: Date): Promise<void> {
  const groupIds = await loadStartingGroupIds(db);
  const first = groupIds?.[0];
  if (groupIds === null || first === undefined) return;
  const group = await getWordGroup(db, first);
  if (group === null) return;
  const [deviceId, ids] = await Promise.all([getDeviceId(db, now), Promise.all(groupIds.map(() => newId(db, now)))]);
  await openStarterParts(db, {
    packId: group.packId,
    packVersion: group.packVersion,
    groupIds,
    ids,
    deviceId,
    unlockedAt: now.toISOString(),
    localDate: localDateOf(now),
  });
}
