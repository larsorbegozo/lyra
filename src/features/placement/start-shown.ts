import type { Camino, CaminoSlice } from '@/features/camino/camino-model';

/** How many parts the result draws around the start one. */
const AROUND = 4;

/** Where the test left the learner, as Home names it: the zone, the part, and its neighbours on the path. */
export interface StartShown {
  zone: number;
  groupTitle: string;
  number: number;
  around: { id: string; icon: CaminoSlice['icon']; start: boolean }[];
}

/** Null when the part is not among the open zones of the path. */
export function startShown(camino: Camino, partId: string): StartShown | null {
  const start = camino.slices.find((slice) => slice.id === partId);
  if (start === undefined) return null;
  const parts = camino.slices.filter((slice) => slice.kind === 'part' && slice.zone === start.zone);
  const from = Math.max(0, Math.min(parts.indexOf(start) - 1, parts.length - AROUND));
  return {
    zone: start.zone,
    groupTitle: start.groupTitle,
    number: start.number,
    around: parts.slice(from, from + AROUND).map(({ id, icon }) => ({ id, icon, start: id === partId })),
  };
}
