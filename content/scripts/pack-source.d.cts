import type { Pack } from '@/core/packs';

export function buildPack(packDir: string): Pack;
export function examplesTable(pack: Pack): string;
export function packFolders(packsDir: string): string[];
