import type { Pack } from '@/core/packs';

import { importPack } from './import-pack';
import type { ImportResult } from './import-pack';
import type { SqlDatabase } from './sql-database';

/** Installs each pack in turn. Safe to run on every start: a pack that is already installed is left alone. */
export async function installPacks(db: SqlDatabase, packs: readonly Pack[], now: Date): Promise<ImportResult[]> {
  const results: ImportResult[] = [];
  for (const pack of packs) results.push(await importPack(db, pack, now));
  return results;
}
