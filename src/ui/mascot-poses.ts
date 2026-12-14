import avatarFile from '../../assets/mascot/Lyra_Avatar.json';
import bodyFile from '../../assets/mascot/Lyra.json';

/** Lyra's poses (design/DESIGN.md §10). Each is a labelled segment, a Lottie marker, on one timeline. */
export const MASCOT_POSES = [
  'idle',
  'happy',
  'curious',
  'listening',
  'celebrating',
  'sleepy',
  /** Lying down, at ease: the welcome. */
  'resting',
  'sad',
  'surprised',
  /** Sitting by her lantern, pleased: Inicio. */
  'happy_lantern',
  /** Lying on the grass with a book: Palabras. */
  'reading',
  /** Lying on the grass, ears up: Misiones. */
  'alert_resting',
  /** Lying on the grass with a heart: Misiones, once today's quests are done. */
  'love',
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

/** Where a pose's frames are, one segment each. A change of pose is a cut. */
export type MascotSegments = Record<MascotPose, MascotSegment>;

export interface MascotArtwork {
  /** The Lottie document, ready for Skottie. */
  json: string;
  /** Frames per second. */
  fps: number;
  /** Square side of the composition: the animation draws at this size until scaled. */
  side: number;
  /** Each pose's loop. Its last frame is a copy of its first, so playing `from` to `to - 1` and starting again is seamless. */
  segments: MascotSegments;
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
  const has = (cm: string) => markers.some((m) => m.cm === cm);
  const segmentOf = (cm: string) => {
    const marker = markers.find((m) => m.cm === cm);
    if (!marker || marker.dr <= 1) throw new Error(`Mascot art has no marker "${cm}"`);
    return { from: marker.tm, to: marker.tm + marker.dr };
  };
  const segments = {} as MascotSegments;
  for (const pose of MASCOT_POSES) segments[pose] = segmentOf(has(pose) ? pose : (STAND_INS[pose] ?? pose));
  return { json: JSON.stringify(file), fps: doc.fr, side: doc.w, segments };
}

const artwork: Record<MascotFraming, MascotArtwork> = {
  body: readArtwork(bodyFile),
  head: readArtwork(avatarFile),
};

export function mascotArtwork(framing: MascotFraming): MascotArtwork {
  return artwork[framing];
}
