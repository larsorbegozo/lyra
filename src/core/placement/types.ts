/** How a start point was decided: the placement test, a chapter the learner chose, or starting from zero. */
export const PLACEMENT_SOURCES = ['test', 'manual', 'from-zero'] as const;
export type PlacementSource = (typeof PLACEMENT_SOURCES)[number];

/**
 * Where teaching starts in a pack (docs/ARCHITECTURE.md, Placement test). Words in the chapters before it are checked
 * rather than taught. Each decision is a new record; the latest one of a pack wins.
 */
export interface Placement {
  /** UUIDv7 made on the device. */
  id: string;
  packId: string;
  packVersion: number;
  startChapterId: string;
  source: PlacementSource;
  /** UTC timestamp, ISO 8601. */
  decidedAt: string;
  /** The learner's local calendar date, `YYYY-MM-DD`. */
  localDate: string;
  deviceId: string;
}
