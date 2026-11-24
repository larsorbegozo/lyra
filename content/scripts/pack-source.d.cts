import type { Pack } from '@/core/packs';

export function buildPack(packDir: string): Pack;
export function bundledAudioModule(packsDir: string): string;
export function examplesTable(pack: Pack): string;
export function packFolders(packsDir: string): string[];
