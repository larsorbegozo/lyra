import type { Placement } from '@/core/placement';

import type { FetchPlacements, SendPlacements } from './placement-sync';

/** The part of the Supabase client that placements use. The real client fits; tests pass a fake. */
export interface PlacementsClient {
  from(table: 'placements'): {
    upsert(
      rows: ServerPlacement[],
      options: { onConflict: 'id'; ignoreDuplicates: true },
    ): PromiseLike<{ error: { message: string } | null }>;
    select(columns: string): {
      order(
        column: string,
        options: { ascending: boolean },
      ): { limit(count: number): PromiseLike<{ data: unknown[] | null; error: { message: string } | null }> };
    };
  };
}

/** A placement as the server's `placements` table stores it (`user_id` is filled in from the signed-in account). */
interface ServerPlacement {
  id: string;
  pack_id: string;
  pack_version: number;
  start_chapter_id: string;
  source: string;
  decided_at: string;
  local_date: string;
  device_id: string;
}

const SERVER_COLUMNS = 'id, pack_id, pack_version, start_chapter_id, source, decided_at, local_date, device_id';
/** Only each pack's latest matters; this is far more than a learner can pile up between syncs. */
const FETCH_LIMIT = 100;

const toServerPlacement = (placement: Placement): ServerPlacement => ({
  id: placement.id,
  pack_id: placement.packId,
  pack_version: placement.packVersion,
  start_chapter_id: placement.startChapterId,
  source: placement.source,
  decided_at: placement.decidedAt,
  local_date: placement.localDate,
  device_id: placement.deviceId,
});

export function sendPlacementsToSupabase(client: PlacementsClient): SendPlacements {
  return async (placements) => {
    const { error } = await client
      .from('placements')
      .upsert(placements.map(toServerPlacement), { onConflict: 'id', ignoreDuplicates: true });
    if (error) throw new Error(`The server did not accept the placements: ${error.message}`);
  };
}

/** The account's most recent placements. Row Level Security keeps every other account's rows out. */
export function fetchPlacementsFromSupabase(client: PlacementsClient): FetchPlacements {
  return async () => {
    const { data, error } = await client
      .from('placements')
      .select(SERVER_COLUMNS)
      .order('decided_at', { ascending: false })
      .limit(FETCH_LIMIT);
    if (error) throw new Error(`The placements could not be read from the server: ${error.message}`);
    return data ?? [];
  };
}
