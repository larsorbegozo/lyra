// The path every learner walks: parts cut into steps, review nodes between them, and three zones by difficulty
// (docs/path-without-keys.md). Everything here is derived from the pack and from the learner's answers; nothing is stored,
// not even the part chosen at a crossroads: once it has an answer, the order of the path says it was chosen.

import { partsInTeachingOrder, wordsToFinish } from '../keys';
import type { GroupParts } from '../keys';

/** New words one step teaches, at most. A part with more is cut into several steps of near-equal size. */
export const NEW_PER_STEP = 6;
/** A review node follows every this many parts on the path. */
export const REVIEW_EVERY_PARTS = 2;
/** Zones by difficulty: the first parts of every group, the second parts, and everything after. */
export const ZONE_COUNT = 3;

/** Cuts a part's words into `ceil(n / NEW_PER_STEP)` steps, in order, the longer ones first (11 words = 6, 5). */
export function splitSteps(wordIds: readonly string[]): string[][] {
  const count = Math.ceil(wordIds.length / NEW_PER_STEP);
  const base = count === 0 ? 0 : Math.floor(wordIds.length / count);
  const longer = wordIds.length - base * count;
  let from = 0;
  return Array.from({ length: count }, (_, index) => {
    const size = index < longer ? base + 1 : base;
    const step = wordIds.slice(from, from + size);
    from += size;
    return step;
  });
}

export interface StepNode {
  kind: 'step';
  /** `partId#stepIndex`: stable while the pack's parts are, since a published part is never re-cut. */
  id: string;
  partId: string;
  stepIndex: number;
  stepCount: number;
  /** The new words this step teaches. */
  wordIds: readonly string[];
  zone: number;
}

/** A review-only node: FSRS fills it with the weakest words of the parts just finished. It teaches nothing new. */
export interface ReviewNode {
  kind: 'review';
  /** `review#lastPartId`. */
  id: string;
  /** The parts it reviews: the ones since the previous review node. */
  partIds: readonly string[];
  zone: number;
}

export type PathNode = StepNode | ReviewNode;

/** What reorders the default line: where the learner has already been, and where they are about to go. */
export interface PathRoute {
  introducedAt: ReadonlyMap<string, string>;
  placedPartIds: ReadonlySet<string>;
  /** The part picked at a crossroads for the session about to be planned. */
  chosenPartId?: string | null;
}

const NO_ROUTE: PathRoute = { introducedAt: new Map(), placedPartIds: new Set() };

/** Every part's zone: the zone of its number inside its group. */
export const zonesOf = (groups: readonly GroupParts[]): Map<string, number> =>
  new Map(groups.flatMap((group) => group.parts.map((part, index) => [part.id, Math.min(index, ZONE_COUNT - 1)] as const)));

/**
 * Teaching order, bent by the learner's choices inside each zone: the parts the placement skipped, then those already
 * begun in the order they were begun, then the chosen one, then the rest. With no history it is teaching order.
 */
function partsInPathOrder(groups: readonly GroupParts[], zones: ReadonlyMap<string, number>, { introducedAt, placedPartIds, chosenPartId }: PathRoute) {
  const ranked = partsInTeachingOrder(groups).map((part) => {
    // ISO 8601 times sort as text.
    const begunAt = part.wordIds.flatMap((id) => introducedAt.get(id) ?? []).sort()[0] ?? '';
    const rank = placedPartIds.has(part.id) ? 0 : begunAt !== '' ? 1 : part.id === chosenPartId ? 2 : 3;
    return { part, zone: zones.get(part.id) ?? 0, rank, begunAt: rank === 1 ? begunAt : '' };
  });
  ranked.sort((a, b) => a.zone - b.zone || a.rank - b.rank || a.begunAt.localeCompare(b.begunAt));
  return ranked.map(({ part }) => part);
}

/** The line: every part's steps, with a review node after every REVIEW_EVERY_PARTS parts. */
export function buildPath(groups: readonly GroupParts[], route: PathRoute = NO_ROUTE): PathNode[] {
  const zones = zonesOf(groups);
  const nodes: PathNode[] = [];
  let sinceReview: string[] = [];
  partsInPathOrder(groups, zones, route).forEach((part, position) => {
    const zone = zones.get(part.id) ?? 0;
    const steps = splitSteps(part.wordIds);
    steps.forEach((wordIds, stepIndex) =>
      nodes.push({ kind: 'step', id: `${part.id}#${stepIndex}`, partId: part.id, stepIndex, stepCount: steps.length, wordIds, zone }),
    );
    sinceReview.push(part.id);
    if ((position + 1) % REVIEW_EVERY_PARTS === 0) {
      nodes.push({ kind: 'review', id: `review#${part.id}`, partIds: sinceReview, zone });
      sinceReview = [];
    }
  });
  return nodes;
}

/** How many steps of each part are not done yet (Hermes has no `Map.groupBy`, so they are counted by hand). */
function stepsToDoByPart(nodes: readonly PathNode[], doneNodeIds: ReadonlySet<string>): Map<string, number> {
  const stepsToDo = new Map<string, number>();
  for (const node of nodes) {
    if (node.kind === 'step') stepsToDo.set(node.partId, (stepsToDo.get(node.partId) ?? 0) + (doneNodeIds.has(node.id) ? 0 : 1));
  }
  return stepsToDo;
}

/** What the learner's history says about the path: when each word was taught, the placement, and the latest session. */
export interface PathHistory {
  /** Words with at least one rated answer, each with the time of its first one (ISO 8601, UTC). Placement answers are unrated. */
  introducedAt: ReadonlyMap<string, string>;
  /** Parts opened by the placement test: the learner already knew them, so their steps are skipped. */
  placedPartIds: ReadonlySet<string>;
  /** When the latest finished session began (ISO 8601, UTC), or null before any. A session of any kind counts. */
  lastSessionStartedAt: string | null;
}

/** The words a review node asks about: those its parts teach, leaving out the parts the placement test skipped. */
export function reviewWordIds(node: ReviewNode, nodes: readonly PathNode[], placedPartIds: ReadonlySet<string>): string[] {
  return nodes.flatMap((other) =>
    other.kind === 'step' && node.partIds.includes(other.partId) && !placedPartIds.has(other.partId) ? other.wordIds : [],
  );
}

/**
 * The nodes done, read from the answers and the sessions and nothing else, so it works on every device and for learners
 * who studied before the path existed. A step is done once all its words have a rated answer, or its part was placed.
 * A review node is done once a session has begun after the last of its words was taught (the session that taught them
 * began earlier), or when all its parts were placed and there is nothing to review.
 */
export function doneNodeIds(nodes: readonly PathNode[], { introducedAt, placedPartIds, lastSessionStartedAt }: PathHistory): Set<string> {
  const done = new Set(
    nodes.flatMap((node) =>
      node.kind === 'step' && (placedPartIds.has(node.partId) || node.wordIds.every((id) => introducedAt.has(id))) ? [node.id] : [],
    ),
  );
  const stepsToDo = stepsToDoByPart(nodes, done);
  for (const node of nodes) {
    if (node.kind !== 'review') continue;
    const reviewed = node.partIds.filter((id) => !placedPartIds.has(id));
    if (reviewed.some((id) => (stepsToDo.get(id) ?? 0) > 0)) continue;
    // Every word is taught here, so each has its first answer; the node opens when the latest of them was given.
    const taughtAt = reviewWordIds(node, nodes, placedPartIds).map((id) => introducedAt.get(id) ?? '');
    const openedAt = taughtAt.reduce((latest, at) => (at > latest ? at : latest), '');
    if (reviewed.length === 0 || (lastSessionStartedAt !== null && lastSessionStartedAt > openedAt)) done.add(node.id);
  }
  return done;
}

/** A part just completed and the next one not begun: the learner may follow the line or turn to another part. */
export interface Crossroads {
  completedPartId: string;
  /** The part the line goes on to, then up to two others of the same zone. */
  partIds: string[];
}

/** Parts offered beside the default one, at most. */
const OTHER_WAYS = 2;

/**
 * Where the path forks now, or null. It does when the next node opens a part nobody has begun and the step before it
 * completed a part. The others are the next parts of other groups in the same zone, the group just completed first.
 */
export function crossroads(
  groups: readonly GroupParts[],
  nodes: readonly PathNode[],
  done: ReadonlySet<string>,
  { introducedAt, placedPartIds }: PathRoute,
): Crossroads | null {
  const at = nodes.findIndex((node) => !done.has(node.id));
  const next = nodes[at];
  if (next?.kind !== 'step' || next.stepIndex > 0 || next.wordIds.some((id) => introducedAt.has(id))) return null;
  const last = nodes.slice(0, at).reverse().find((node) => node.kind === 'step');
  if (last === undefined || placedPartIds.has(last.partId)) return null;
  const untouched = new Set(
    nodes.flatMap((node) =>
      node.kind === 'step' && node.stepIndex === 0 && node.zone === next.zone && !done.has(node.id) && !node.wordIds.some((id) => introducedAt.has(id))
        ? [node.partId]
        : [],
    ),
  );
  const from = groups.find((group) => group.parts.some((part) => part.id === last.partId));
  // A group's parts open in order, so only its first untouched one can be offered.
  const others = [...(from ? [from] : []), ...groups.filter((group) => group !== from)]
    .flatMap((group) => {
      const part = group.parts.find((candidate) => untouched.has(candidate.id));
      return part === undefined || part.id === next.partId ? [] : [part.id];
    })
    .slice(0, OTHER_WAYS);
  return { completedPartId: last.partId, partIds: [next.partId, ...others] };
}

export interface PathState {
  /** The node "Empezar" plays: the first one not done, or null when the whole path is done. */
  nextNode: PathNode | null;
  /** Parts whose steps are all done. A part with no words is never completed. */
  completedPartIds: ReadonlySet<string>;
  /** Zones the learner can see: up to the one the next node is in, all of them when the path is done. */
  openZoneCount: number;
}

/** Where the learner is on the path, given the ids of the nodes whose session is finished. */
export function pathState(nodes: readonly PathNode[], doneNodeIds: ReadonlySet<string>): PathState {
  const nextNode = nodes.find((node) => !doneNodeIds.has(node.id)) ?? null;
  return {
    nextNode,
    completedPartIds: new Set([...stepsToDoByPart(nodes, doneNodeIds)].flatMap(([partId, left]) => (left === 0 ? [partId] : []))),
    openZoneCount: nextNode === null ? ZONE_COUNT : nextNode.zone + 1,
  };
}

/** What the words of a part are, right now, from the learner's cards: each set holds a level and everything above it. */
export interface WordLevels {
  /** Answered right on two different local dates. */
  learned: ReadonlySet<string>;
  /** Familiar or mastered. */
  familiar: ReadonlySet<string>;
  /** Mastered. */
  mastered: ReadonlySet<string>;
}

/**
 * A part's stars, 0 to 3: one for each level where four in five of its words have reached it, counted in order, so the
 * second star never shows without the first. They follow the words' current state and drop when words are forgotten.
 */
export function masteryStars(wordIds: readonly string[], { learned, familiar, mastered }: WordLevels): 0 | 1 | 2 | 3 {
  const needed = wordsToFinish(wordIds.length);
  if (needed === 0) return 0;
  const reached = (level: ReadonlySet<string>) => wordIds.filter((id) => level.has(id)).length >= needed;
  if (!reached(learned)) return 0;
  if (!reached(familiar)) return 1;
  return reached(mastered) ? 3 : 2;
}
