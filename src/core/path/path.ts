// The path every learner walks: parts cut into steps, review nodes between them, and three zones by difficulty
// (docs/path-without-keys.md). Everything here is derived from the pack and from which steps are done; nothing is stored.
// Forks (choosing among parts) are not here yet: the default line is one list of nodes in teaching order.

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

/** The default line: every part's steps in teaching order, with a review node after every REVIEW_EVERY_PARTS parts. */
export function buildPath(groups: readonly GroupParts[]): PathNode[] {
  // Every part the teaching order lists comes from these groups, so the lookup below always finds its number.
  const number = new Map(groups.flatMap((group) => group.parts.map((part, index) => [part.id, index] as const)));
  const nodes: PathNode[] = [];
  let sinceReview: string[] = [];
  partsInTeachingOrder(groups).forEach((part, position) => {
    const zone = Math.min(number.get(part.id) ?? 0, ZONE_COUNT - 1);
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
