// Motion tokens from design/DESIGN.md §6. Durations in ms; springs as Reanimated 4 `withSpring` duration configs.

/**
 * How fast the app's movement plays, against the brief it was first tuned to (1). Lars found it too quick to enjoy at
 * 1, so screens, hand-overs and entrances take 1 / 0.75 as long (15 December 2026). Press feedback, small fades and
 * everything that is not movement keep their own times. One number to change if it should be quicker or slower.
 */
export const motionSpeed = 0.75;
const slowed = (ms: number) => Math.round(ms / motionSpeed);

export const duration = {
  /** Press feedback, toggles. */
  instant: 80,
  /** Small fades, exits. */
  fast: 120,
  /** Screen and sheet entry, most transitions. */
  base: slowed(240),
  /** Large movement, constellation reveal steps. */
  slow: slowed(360),
  /** A screen arriving (§6, Screens); an activity takes `slow`. */
  screen: slowed(280),
  /** Starting an activity (§6, Screens): a session, Repaso, a Contrarreloj run, onboarding. */
  activity: slowed(320),
  /** One exercise arriving in a session (§6); the one answered leaves in `exitDurationShare` of it. */
  exercise: slowed(220),
  /** Entrances (§6): how long the blocks of an arriving screen wait for it. */
  screenBlocks: slowed(200),
  /** How long the icon and name stay before a session of the path (§14): the group's icon plays (2 s), then holds a moment. */
  sessionIntro: 2500,
  /** The same before a review or a Contrarreloj, whose icon takes 3 s to play (§14): it holds a moment after. */
  reviewIntro: 3300,
  /** One pass of the lighter band across the silhouettes of something loading. */
  shimmer: 900,
  /** Entrances (§6): each block of a screen arrives this long after the one above it. */
  arriveStep: 60,
  /** Results and milestone sequences: each step is 600–1200 ms, the whole sequence at most `celebrateMax`. */
  celebrateMin: 600,
  celebrateMax: 1200,
  /** Contrarreloj (§14): one number of the start count, and how long an answer stays before the next card. */
  countStep: 700,
  /** How long "¡Ya!" stands before a run's clock starts. */
  countGo: 500,
  /** How long a run's score takes to count up on its results. */
  countUp: 800,
  answerRight: 300,
  answerWrong: 800,
  /** Home (§14): how long Lyra celebrates after a session before she settles and says something new. */
  lyraCelebrates: 10_000,
  /** Home (§14): how long Lyra stays sad after a session was left unfinished, a little shorter than her celebration. */
  lyraSad: 8_000,
} as const;

/** Cubic-bezier control points [x1, y1, x2, y2], for `Easing.bezier(...)`. */
export const ease = {
  /** Things that move on screen. */
  standard: [0.2, 0, 0, 1],
  /** Arriving. */
  enter: [0.16, 1, 0.3, 1],
  /** Growing out of something small (§6, Screens): it starts gently, so where it comes from is seen. */
  grow: [0.4, 0, 0.2, 1],
  /** Leaving. Use about 70% of the matching enter duration. */
  exit: [0.4, 0, 1, 1],
  /** Letting go of something pressed: it goes a little past its size and comes back. */
  release: [0.34, 1.3, 0.64, 1],
} as const;

/** Entrances (§6): how many blocks of a screen arrive one after another; any after them only fade in. */
export const arriveStaggered = 8;

/** Leaving takes this share of the matching enter duration. */
export const exitDurationShare = 0.7;

export const spring = {
  /** Correct match pop, badges appearing, stars brightening. */
  pop: { dampingRatio: 0.65, duration: 350 },
  /** Tiles sliding into place, drag release. */
  settle: { dampingRatio: 0.8, duration: 400 },
  /** Sheets, cards, anything that must not wobble. */
  soft: { dampingRatio: 1, duration: 300 },
} as const;
