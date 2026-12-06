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
  'sad',
  'surprised',
] as const;
export type MascotPose = (typeof MASCOT_POSES)[number];

/** `body` is the whole dog; `head` is only her head, for places with little room (the 48dp size). */
export type MascotFraming = 'body' | 'head';

export interface MascotSegment {
  /** First frame of the pose, and the frame after its last one. */
  from: number;
  to: number;
}

export interface MascotArtwork {
  /** The Lottie document, ready for Skottie. */
  json: string;
  /** Frames per second. */
  fps: number;
  /** Square side of the composition: the animation draws at this size until scaled. */
  side: number;
  segments: Record<MascotPose, MascotSegment>;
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
  const segments = {} as Record<MascotPose, MascotSegment>;
  for (const pose of MASCOT_POSES) {
    const marker = markers.find((m) => m.cm === pose);
    if (!marker || marker.dr <= 1) throw new Error(`Mascot art has no marker for the pose "${pose}"`);
    segments[pose] = { from: marker.tm, to: marker.tm + marker.dr };
  }
  return { json: JSON.stringify(file), fps: doc.fr, side: doc.w, segments };
}

const artwork: Record<MascotFraming, MascotArtwork> = {
  body: readArtwork(bodyFile),
  head: readArtwork(avatarFile),
};

export function mascotArtwork(framing: MascotFraming): MascotArtwork {
  return artwork[framing];
}
