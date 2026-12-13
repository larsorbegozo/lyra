import { masteryStars, pathState } from '@/core/path';
import type { PathNode, WordLevels } from '@/core/path';

// What the Camino draws (docs/path-without-keys.md, "What the screens show"): the path's nodes cut into slices, one per
// part (its steps and a stars node) or per review node, each with the state of its tiles. Pure, so it is tested without a screen.

export type TileStatus = 'done' | 'next' | 'todo';

export interface CaminoTile {
  nodeId: string;
  status: TileStatus;
}

/** What the screen needs to know about a part, from the pack's groups and the learner's answers. */
export interface PartFacts {
  groupTitle: string;
  /** The part's number inside its group, from 1. */
  number: number;
  /** The group's color key as the pack names it. */
  color: string | null;
  /** The group's icon key as the pack names it. */
  icon: string | null;
  wordIds: readonly string[];
}

export interface CaminoSlice {
  /** The part's id, or the review node's. */
  id: string;
  kind: 'part' | 'review';
  zone: number;
  tiles: CaminoTile[];
  /** Index of the slice's first tile along the whole path, which sets where the zigzag is. */
  start: number;
  color: string | null;
  icon: string | null;
  groupTitle: string;
  number: number;
  /** The learner's placement test showed they knew it: its steps are done and it earns nothing. */
  placed: boolean;
  completed: boolean;
  /** Stars on the stars node, only once the part is completed and not placed. */
  stars: 0 | 1 | 2 | 3;
  /** Whether the next step is one of its tiles. */
  hasNext: boolean;
  /** How many slices lie between the next step and this one (0 for the slice with the next step and behind it). */
  ahead: number;
}

export interface Camino {
  /** Slices from the start of the path to the last zone reached. */
  slices: CaminoSlice[];
  /** Zones the learner has reached, which the screen shows; the next one is only fog. */
  openZoneCount: number;
  /** All the zones are reached: there is no fog. */
  allOpen: boolean;
  /** The step the learner plays next, null when the path is done. */
  next: PathNode | null;
  /** For each zone, from the first: its parts completed and its parts in all, for the panel's meter. */
  zoneProgress: { done: number; total: number }[];
}

/** Nodes a slice takes along the path: its own, and the stars node after the steps of a part. */
export const slotsOf = (slice: Pick<CaminoSlice, 'kind' | 'tiles'>): number => slice.tiles.length + (slice.kind === 'part' ? 1 : 0);

export function buildCamino(
  nodes: readonly PathNode[],
  done: ReadonlySet<string>,
  placedPartIds: ReadonlySet<string>,
  parts: ReadonlyMap<string, PartFacts>,
  levels: WordLevels,
  zoneCount: number,
): Camino {
  const { nextNode, completedPartIds, openZoneCount } = pathState(nodes, done);
  const statusOf = (node: PathNode): TileStatus => (done.has(node.id) ? 'done' : node === nextNode ? 'next' : 'todo');
  const grouped: { id: string; kind: 'part' | 'review'; zone: number; nodes: PathNode[] }[] = [];
  for (const node of nodes) {
    if (node.zone >= openZoneCount) break;
    const last = grouped[grouped.length - 1];
    if (node.kind === 'step' && last?.kind === 'part' && last.id === node.partId) last.nodes.push(node);
    else grouped.push({ id: node.kind === 'step' ? node.partId : node.id, kind: node.kind === 'step' ? 'part' : 'review', zone: node.zone, nodes: [node] });
  }
  const nextAt = nextNode === null ? -1 : grouped.findIndex((slice) => slice.nodes.includes(nextNode));
  let start = 0;
  const slices = grouped.map((slice, index): CaminoSlice => {
    const facts = parts.get(slice.id);
    const tiles = slice.nodes.map((node) => ({ nodeId: node.id, status: statusOf(node) }));
    const completed = slice.kind === 'part' && completedPartIds.has(slice.id);
    const placed = slice.kind === 'part' && placedPartIds.has(slice.id);
    const built: CaminoSlice = {
      id: slice.id,
      kind: slice.kind,
      zone: slice.zone,
      tiles,
      start,
      color: facts?.color ?? null,
      icon: facts?.icon ?? null,
      groupTitle: facts?.groupTitle ?? '',
      number: facts?.number ?? 0,
      placed,
      completed,
      stars: completed && !placed && facts ? masteryStars(facts.wordIds, levels) : 0,
      hasNext: tiles.some((tile) => tile.status === 'next'),
      ahead: nextAt < 0 ? 0 : Math.max(0, index - nextAt),
    };
    start += slotsOf(built);
    return built;
  });
  const zoneProgress = Array.from({ length: zoneCount }, (_, zone) => {
    const ids = new Set(nodes.flatMap((node) => (node.kind === 'step' && node.zone === zone ? [node.partId] : [])));
    return { done: [...ids].filter((id) => completedPartIds.has(id)).length, total: ids.size };
  });
  return {
    slices,
    openZoneCount,
    allOpen: openZoneCount >= zoneCount,
    next: nextNode,
    zoneProgress,
  };
}
