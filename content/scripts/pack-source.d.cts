import type { Pack } from '@/core/packs';

export function buildPack(packDir: string): Pack;
export function bundledAudioModule(packsDir: string): string;
export function examplesTable(pack: Pack): string;
export function packFolders(packsDir: string): string[];

export interface GlossEntry {
  term: string;
  sense: string | undefined;
  translations: string[];
  hint: string | undefined;
}
/** The lines of a pack's glosses.txt. */
export function readEntries(glossesPath: string): GlossEntry[];
/** Word id -> its checked example order, from a pack's word-order.txt. A missing file checks nothing. */
export function readWordOrders(wordOrdersPath: string): Map<string, 'one' | 'free'>;
/** Word -> frequency rank (1 = most frequent) from a word list CSV. */
export function readWordRanks(csvPath: string): Map<string, number>;
