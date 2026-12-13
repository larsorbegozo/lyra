import avatarFile from '../../assets/mascot/Lyra_Avatar.json';
import bodyFile from '../../assets/mascot/Lyra.json';

import { duration } from './theme/motion';

/** Lyra's poses (design/DESIGN.md §10). Each is a labelled segment, a Lottie marker, on one timeline. */
export const MASCOT_POSES = [
  'idle',
  'happy',
  'curious',
  'listening',
  'celebrating',
  'sleepy',
  'sad',
  'surprised',
] as const;
export type MascotPose = (typeof MASCOT_POSES)[number];

/** Poses the art does not draw yet (13 December 2026): another pose's loop stands in for them. */
const STAND_INS: Partial<Record<MascotPose, MascotPose>> = { sad: 'idle', surprised: 'celebrating' };

/** `body` is the whole dog; `head` is only her head, for places with little room (the 48dp size). */
export type MascotFraming = 'body' | 'head';

export interface MascotSegment {
  /** First frame of the pose, and the frame after its last one. */
  from: number;
  to: number;
}

/** Where a pose's frames are, one segment each (see `tooling/mascot/build.py`). */
export type MascotSegments = Record<MascotPose, MascotSegment>;

export interface MascotArtwork {
  /** The Lottie document, ready for Skottie. */
  json: string;
  /** Frames per second. */
  fps: number;
  /** Square side of the composition: the animation draws at this size until scaled. */
  side: number;
  /**
   * Each pose's loop. Its last frame is an exact copy of its first, so playing from `from` to `to - 1` and starting again
   * is seamless. `idle` is the rest: her first frame is the one every pose enters from and leaves to.
   */
  segments: MascotSegments;
  /** Plays once, from rest to the first frame of the pose's loop. None for `idle`, or for art with no ways in and out. */
  enters: Partial<MascotSegments>;
  /** Plays once, from the pose's loop's first frame back to rest. None for `idle`. */
  leaves: Partial<MascotSegments>;
}

interface Marker {
  cm: string;
  tm: number;
  dr: number;
}

function isMarker(value: unknown): value is Marker {
  if (typeof value !== 'object' || value === null) return false;
  const marker = value as Record<string, unknown>;
  return typeof marker.cm === 'string' && typeof marker.tm === 'number' && typeof marker.dr === 'number';
}

/** Reads the poses out of a Lottie file's markers, and refuses a file that is missing one. Pure: tested in plain Node. */
export function readArtwork(file: unknown): MascotArtwork {
  const doc = file as { fr?: unknown; w?: unknown; h?: unknown; markers?: unknown };
  if (typeof doc.fr !== 'number' || typeof doc.w !== 'number' || doc.w !== doc.h) {
    throw new Error('Mascot art must be a square Lottie with a frame rate');
  }
  const markers = Array.isArray(doc.markers) ? doc.markers.filter(isMarker) : [];
  const segmentOf = (cm: string) => {
    const marker = markers.find((m) => m.cm === cm);
    if (!marker || marker.dr <= 1) throw new Error(`Mascot art has no marker "${cm}"`);
    return { from: marker.tm, to: marker.tm + marker.dr };
  };
  const segments = {} as MascotSegments;
  const enters: Partial<MascotSegments> = {};
  const leaves: Partial<MascotSegments> = {};
  // Art with no ways in and out cuts straight from one loop to the next.
  const hasWays = markers.some((m) => m.cm.includes(':'));
  for (const pose of MASCOT_POSES) {
    segments[pose] = segmentOf(markers.some((m) => m.cm === pose) ? pose : (STAND_INS[pose] ?? pose));
    if (pose === 'idle' || !hasWays) continue;
    enters[pose] = segmentOf(`${pose}:in`);
    leaves[pose] = segmentOf(`${pose}:out`);
  }
  return { json: JSON.stringify(file), fps: doc.fr, side: doc.w, segments, enters, leaves };
}

const artwork: Record<MascotFraming, MascotArtwork> = {
  body: readArtwork(bodyFile),
  head: readArtwork(avatarFile),
};

export function mascotArtwork(framing: MascotFraming): MascotArtwork {
  return artwork[framing];
}

/** Frames `from` to `to` played in order, at the art's frame rate. */
export interface PlayStep {
  from: number;
  /** Lower than `from` when she rewinds a loop to its start. */
  to: number;
  ms: number;
}

export interface Transition {
  /** What to play first: out of where she is, back to rest, and into the new pose. */
  steps: PlayStep[];
  /** What loops once the steps are done. */
  loop: MascotSegment;
}

const stepOf = (art: MascotArtwork, from: number, to: number, atMost = Infinity, speed = 1): PlayStep => ({
  from,
  to,
  ms: Math.min((Math.abs(to - from) / art.fps / speed) * 1000, atMost),
});

/** A whole way in or out: its first frame to its last. */
const wayOf = (art: MascotArtwork, segment: MascotSegment) => stepOf(art, segment.from, segment.to - 1);

/**
 * Out of a loop: to whichever end is nearer, as its first and last frames are the same, at twice her own speed and in half a second
 * at most, so a reaction is not kept waiting by a loop of several seconds and the winding up does not read as a scrub.
 */
function outOfLoop(art: MascotArtwork, loop: MascotSegment, frame: number): PlayStep {
  const last = loop.to - 1;
  return stepOf(art, frame, frame - loop.from < last - frame ? loop.from : last, duration.lyraHurries, duration.lyraHurrySpeed);
}

/**
 * How she gets to `target` from `frame` without a cut. Every segment ends on the frame the next one starts on, so playing
 * them back to back is seamless: wind up the loop that is playing, leave the pose, and enter the new one. Pure, so it is
 * tested in plain Node.
 */
export function transitionTo(art: MascotArtwork, frame: number, target: MascotPose): Transition {
  if (Object.keys(art.enters).length === 0) return { steps: [], loop: art.segments[target] };
  const steps: PlayStep[] = [];
  const within = (segment: MascotSegment | undefined): segment is MascotSegment =>
    segment !== undefined && frame >= segment.from && frame < segment.to;
  const restOf = (segment: MascotSegment) => stepOf(art, frame, segment.to - 1);
  for (const pose of MASCOT_POSES) {
    const loop = art.segments[pose];
    const enter = art.enters[pose];
    const leave = art.leaves[pose];
    if (within(loop)) {
      steps.push(outOfLoop(art, loop, frame));
      if (leave) steps.push(wayOf(art, leave));
    } else if (within(enter)) {
      steps.push(restOf(enter));
      if (leave) steps.push(wayOf(art, leave));
    } else if (within(leave)) {
      steps.push(restOf(leave));
    }
  }
  const enter = art.enters[target];
  if (enter) steps.push(wayOf(art, enter));
  return { steps: steps.filter((step) => step.ms > 0), loop: art.segments[target] };
}

/**
 * The frame to show `ms` after a plan began: the steps in order, then the loop, which runs `from` to `to - 1` and starts
 * again. A worklet: the UI thread calls it for every frame, and the JS side calls it to know where she is when the pose
 * changes (reading the derived frame there can return a stale value).
 */
export function frameAt(plan: Transition, ms: number, fps: number): number {
  'worklet';
  let left = ms;
  for (const step of plan.steps) {
    if (left < step.ms) return step.from + (step.to - step.from) * (left / step.ms);
    left -= step.ms;
  }
  return plan.loop.from + (left / 1000) * fps;
}
