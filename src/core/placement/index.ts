export {
  PLACEMENT_CONFIDENCE,
  PLACEMENT_EXERCISE,
  PLACEMENT_MAX_ITEMS,
  PLACEMENT_MIN_ITEMS,
  PLACEMENT_QUANTILE,
  PLACEMENT_WINDOW,
  placementPosterior,
  placementStep,
} from './placement';
export type { PlacementProbe, PlacementPart, PlacementStep } from './placement';
export { PLACEMENT_SOURCES } from './types';
export type { Placement, PlacementSource } from './types';
export { CHECKS_BEFORE_JUDGING, CHECKS_PASS_SHARE, failedChecks, splitByPlacement } from './checks';
export type { SplitWords, UnansweredWord } from './checks';
