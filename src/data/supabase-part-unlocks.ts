import type { PartUnlock } from '@/core/keys';

import type { FetchPage } from './download-cursor';
import type { SendPartUnlocks } from './part-unlock-sync';
import { selectAfter } from './supabase-cursor';
import type { CursorQuery } from './supabase-cursor';

/** The part of the Supabase client that part unlocks use. The real client fits; tests pass a fake. */
export interface PartUnlocksClient {
  from(table: 'part_unlocks'): {
    upsert(
      rows: ServerPartUnlock[],
      options: { onConflict: 'id'; ignoreDuplicates: true },
    ): PromiseLike<{ error: { message: string } | null }>;
    select(columns: string): CursorQuery;
  };
}

/** An unlock as the server's `part_unlocks` table stores it (`user_id` is filled in from the signed-in account). */
interface ServerPartUnlock {
  id: string;
  pack_id: string;
  pack_version: number;
  part_id: string;
  source: string;
  unlocked_at: string;
  local_date: string;
  device_id: string;
}

const SERVER_COLUMNS = 'id, pack_id, pack_version, part_id, source, unlocked_at, local_date, device_id, received_at';

const toServerPartUnlock = (unlock: PartUnlock): ServerPartUnlock => ({
  id: unlock.id,
  pack_id: unlock.packId,
  pack_version: unlock.packVersion,
  part_id: unlock.partId,
  source: unlock.source,
  unlocked_at: unlock.unlockedAt,
  local_date: unlock.localDate,
  device_id: unlock.deviceId,
});

export function sendPartUnlocksToSupabase(client: PartUnlocksClient): SendPartUnlocks {
  return async (unlocks) => {
    const { error } = await client
      .from('part_unlocks')
      .upsert(unlocks.map(toServerPartUnlock), { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw new Error(`The server did not accept the part unlocks: ${error.message}`);
  };
}

export function fetchPartUnlocksFromSupabase(client: PartUnlocksClient): FetchPage {
  return (after, limit) => selectAfter(client.from('part_unlocks').select(SERVER_COLUMNS), after, limit, 'part unlocks');
}
