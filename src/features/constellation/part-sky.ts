import { STRIP_ASPECT, clusterLines, layoutStrip } from '@/core/constellation';
import type { SkyStar } from '@/ui/constellation';

import { knownWordIds } from '../vocabulary/word-entries';
import type { WordEntry } from '../vocabulary/word-entries';

/**
 * A part as the preview draws it (design/DESIGN.md §9, "Inside a group, redesigned"): its words as stars in small
 * constellations from left to right, and the lines of the groups whose words are all known. The same on the group's
 * screen, on Home and on the results.
 */
export function partSky(entries: readonly WordEntry[]): { stars: SkyStar[]; lines: [string, string][] } {
  const clusters = layoutStrip(entries.map(({ word }) => word.id));
  const places = new Map(clusters.flat().map((place) => [place.id, place]));
  const stars = entries.map(({ word, state, due }): SkyStar => ({
    id: word.id,
    x: places.get(word.id)?.x ?? 0.5,
    y: places.get(word.id)?.y ?? 0.5,
    state,
    due,
  }));
  return { stars, lines: clusterLines(clusters, knownWordIds(entries), STRIP_ASPECT) };
}
