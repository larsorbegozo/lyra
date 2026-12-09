/** Animation stops if frames average slower than this over a second: below 45 fps (design/DESIGN.md §6). */
export const SLOW_FRAME_MS = 22;
/** A gap this long means the app was suspended, not that a frame was slow. */
export const SUSPENDED_MS = 1000;
/** The length of one measured window. */
export const WINDOW_MS = 1000;
/**
 * Measuring starts this long after a screen shows an animation. Mounting a screen, parsing the art and the first pop or
 * glow all land in the first moments, and one slow second there said nothing about the animation itself (the A22 froze
 * Lyra on Misiones and on the session results that way, 9 December 2026).
 */
export const GRACE_MS = 1500;
/** A window slower than the budget counts as a strike, and a strike that is followed by a good window is forgiven. */
export const STRIKES_TO_STOP = 2;
/** Once stopped, she may try again after this long: a slow patch should not still her for the rest of the screen. */
export const RETRY_AFTER_MS = 4000;
/** After this many stops the phone really cannot keep up, and she stays still. */
export const MAX_STOPS = 2;

export interface BudgetState {
  /** Time and frames in the window being measured; `grace` is what is left of the grace period. */
  elapsed: number;
  frames: number;
  grace: number;
  /** Slow windows in a row. */
  strikes: number;
  /** How long the animation has been stopped, and how many times it has been. */
  stoppedFor: number;
  stops: number;
  stopped: boolean;
}

/** A worklet: the watchdog calls it on the UI thread, where a plain function does not exist. */
export function freshBudget(): BudgetState {
  'worklet';
  return {
    elapsed: 0,
    frames: 0,
    grace: GRACE_MS,
    strikes: 0,
    stoppedFor: 0,
    stops: 0,
    stopped: false,
  };
}

/**
 * Takes one frame's duration and returns the new state. Pure and a worklet: the UI thread calls it for every frame, and
 * tests call it in plain Node. Stopped is a decision, not a verdict: a stopped animation tries again after
 * `RETRY_AFTER_MS`, and only stops for good after `MAX_STOPS` stops.
 */
export function stepBudget(state: BudgetState, delta: number): BudgetState {
  'worklet';
  if (delta > SUSPENDED_MS)
    return { ...state, elapsed: 0, frames: 0, grace: GRACE_MS, strikes: 0 };
  if (state.stopped) {
    if (state.stops >= MAX_STOPS) return state;
    const stoppedFor = state.stoppedFor + delta;
    if (stoppedFor < RETRY_AFTER_MS) return { ...state, stoppedFor };
    return { ...freshBudget(), stops: state.stops };
  }
  if (state.grace > 0)
    return { ...state, grace: Math.max(0, state.grace - delta) };
  const elapsed = state.elapsed + delta;
  const frames = state.frames + 1;
  if (elapsed < WINDOW_MS) return { ...state, elapsed, frames };
  const slow = elapsed / frames > SLOW_FRAME_MS;
  const strikes = slow ? state.strikes + 1 : 0;
  const stopped = strikes >= STRIKES_TO_STOP;
  return {
    ...state,
    elapsed: 0,
    frames: 0,
    strikes,
    stopped,
    stoppedFor: 0,
    stops: stopped ? state.stops + 1 : state.stops,
  };
}
