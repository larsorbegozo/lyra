import type { MotionArt } from '@/ui/motion-sprite';
import { duration, nightScene } from '@/ui/theme';

/** A group's scene before its sessions (design/DESIGN.md §14, Session intro): a silent loop, its still, and the icon that plays once. */
export interface SessionScene {
  video: number;
  poster: number;
  icon: MotionArt;
  /** The icon's size on screen in dp, from the screen's width. */
  iconSize: (screenWidth: number) => number;
  /** How long the scene stands before the session: its icon's animation, then a moment to hold. */
  introMs: number;
  /** The scene's top row, so the sky above it on a tall screen is the same colour. */
  sky: string;
}

const GROUP_ICON = 160;

type Art = Omit<SessionScene, 'sky' | 'iconSize' | 'introMs'>;

// Keyed by the pack's group id, never its name. Lars's art, made with ChatGPT (assets/session-intro).
const SCENES: Readonly<Record<string, Art>> = {
  connectors: {
    video: require('../../../assets/session-intro/connectors.mp4'),
    poster: require('../../../assets/session-intro/connectors.jpg'),
    icon: { moving: require('../../../assets/session-intro/connectors-icon.webp'), still: require('../../../assets/session-intro/connectors-icon-still.png') },
  },
  verbs: {
    video: require('../../../assets/session-intro/verbs.mp4'),
    poster: require('../../../assets/session-intro/verbs.jpg'),
    icon: { moving: require('../../../assets/session-intro/verbs-icon.webp'), still: require('../../../assets/session-intro/verbs-icon-still.png') },
  },
  adjectives: {
    video: require('../../../assets/session-intro/adjectives.mp4'),
    poster: require('../../../assets/session-intro/adjectives.jpg'),
    icon: { moving: require('../../../assets/session-intro/adjectives-icon.webp'), still: require('../../../assets/session-intro/adjectives-icon-still.png') },
  },
  when: {
    video: require('../../../assets/session-intro/when.mp4'),
    poster: require('../../../assets/session-intro/when.jpg'),
    icon: { moving: require('../../../assets/session-intro/when-icon.webp'), still: require('../../../assets/session-intro/when-icon-still.png') },
  },
  talk: {
    video: require('../../../assets/session-intro/talk.mp4'),
    poster: require('../../../assets/session-intro/talk.jpg'),
    icon: { moving: require('../../../assets/session-intro/talk-icon.webp'), still: require('../../../assets/session-intro/talk-icon-still.png') },
  },
  where: {
    video: require('../../../assets/session-intro/where.mp4'),
    poster: require('../../../assets/session-intro/where.jpg'),
    icon: { moving: require('../../../assets/session-intro/where-icon.webp'), still: require('../../../assets/session-intro/where-icon-still.png') },
  },
  'money-work': {
    video: require('../../../assets/session-intro/money-work.mp4'),
    poster: require('../../../assets/session-intro/money-work.jpg'),
    icon: { moving: require('../../../assets/session-intro/money-work-icon.webp'), still: require('../../../assets/session-intro/money-work-icon-still.png') },
  },
  people: {
    video: require('../../../assets/session-intro/people.mp4'),
    poster: require('../../../assets/session-intro/people.jpg'),
    icon: { moving: require('../../../assets/session-intro/people-icon.webp'), still: require('../../../assets/session-intro/people-icon-still.png') },
  },
  time: {
    video: require('../../../assets/session-intro/time.mp4'),
    poster: require('../../../assets/session-intro/time.jpg'),
    icon: { moving: require('../../../assets/session-intro/time-icon.webp'), still: require('../../../assets/session-intro/time-icon-still.png') },
  },
  mind: {
    video: require('../../../assets/session-intro/mind.mp4'),
    poster: require('../../../assets/session-intro/mind.jpg'),
    icon: { moving: require('../../../assets/session-intro/mind-icon.webp'), still: require('../../../assets/session-intro/mind-icon-still.png') },
  },
  school: {
    video: require('../../../assets/session-intro/school.mp4'),
    poster: require('../../../assets/session-intro/school.jpg'),
    icon: { moving: require('../../../assets/session-intro/school-icon.webp'), still: require('../../../assets/session-intro/school-icon-still.png') },
  },
  body: {
    video: require('../../../assets/session-intro/body.mp4'),
    poster: require('../../../assets/session-intro/body.jpg'),
    icon: { moving: require('../../../assets/session-intro/body-icon.webp'), still: require('../../../assets/session-intro/body-icon-still.png') },
  },
  places: {
    video: require('../../../assets/session-intro/places.mp4'),
    poster: require('../../../assets/session-intro/places.jpg'),
    icon: { moving: require('../../../assets/session-intro/places-icon.webp'), still: require('../../../assets/session-intro/places-icon-still.png') },
  },
  arts: {
    video: require('../../../assets/session-intro/arts.mp4'),
    poster: require('../../../assets/session-intro/arts.jpg'),
    icon: { moving: require('../../../assets/session-intro/arts-icon.webp'), still: require('../../../assets/session-intro/arts-icon-still.png') },
  },
  home: {
    video: require('../../../assets/session-intro/home.mp4'),
    poster: require('../../../assets/session-intro/home.jpg'),
    icon: { moving: require('../../../assets/session-intro/home-icon.webp'), still: require('../../../assets/session-intro/home-icon-still.png') },
  },
  colors: {
    video: require('../../../assets/session-intro/colors.mp4'),
    poster: require('../../../assets/session-intro/colors.jpg'),
    icon: { moving: require('../../../assets/session-intro/colors-icon.webp'), still: require('../../../assets/session-intro/colors-icon-still.png') },
  },
  nature: {
    video: require('../../../assets/session-intro/nature.mp4'),
    poster: require('../../../assets/session-intro/nature.jpg'),
    icon: { moving: require('../../../assets/session-intro/nature-icon.webp'), still: require('../../../assets/session-intro/nature-icon-still.png') },
  },
  food: {
    video: require('../../../assets/session-intro/food.mp4'),
    poster: require('../../../assets/session-intro/food.jpg'),
    icon: { moving: require('../../../assets/session-intro/food-icon.webp'), still: require('../../../assets/session-intro/food-icon-still.png') },
  },
  weather: {
    video: require('../../../assets/session-intro/weather.mp4'),
    poster: require('../../../assets/session-intro/weather.jpg'),
    icon: { moving: require('../../../assets/session-intro/weather-icon.webp'), still: require('../../../assets/session-intro/weather-icon-still.png') },
  },
  clothes: {
    video: require('../../../assets/session-intro/clothes.mp4'),
    poster: require('../../../assets/session-intro/clothes.jpg'),
    icon: { moving: require('../../../assets/session-intro/clothes-icon.webp'), still: require('../../../assets/session-intro/clothes-icon-still.png') },
  },
};

/** The key of the review nodes' scene: the red book of the Repasos (Lars, 15 December 2026). */
export const REVIEW_SCENE = 'review';

const REVIEW: Art = {
  video: require('../../../assets/session-intro/review.mp4'),
  poster: require('../../../assets/session-intro/review.jpg'),
  // The book opens and closes once (3 s at 24 fps); its transparent canvas has room for the cover to open.
  icon: { moving: require('../../../assets/session-intro/review-icon.webp'), still: require('../../../assets/session-intro/review-icon-still.png') },
};

/** The key of Contrarreloj's scene: the stopwatch over the racetrack (Lars, 15 December 2026). */
export const CONTRARRELOJ_SCENE = 'contrarreloj';

const CONTRARRELOJ: Art = {
  video: require('../../../assets/session-intro/contrarreloj.mp4'),
  poster: require('../../../assets/session-intro/contrarreloj.jpg'),
  // The stopwatch plays once (3 s at 24 fps) and holds its last frame.
  icon: { moving: require('../../../assets/session-intro/contrarreloj-icon.webp'), still: require('../../../assets/session-intro/contrarreloj-icon-still.png') },
};

/** The scene of a group, of the review nodes (`REVIEW_SCENE`), of Contrarreloj, or null for a group with no art yet. */
export function sessionScene(key: string | undefined): SessionScene | null {
  if (key === undefined) return null;
  if (key === REVIEW_SCENE) return { ...REVIEW, iconSize: (width) => (width * 2) / 3, introMs: duration.reviewIntro, sky: nightScene.reviewSky };
  if (key === CONTRARRELOJ_SCENE) return { ...CONTRARRELOJ, iconSize: () => GROUP_ICON, introMs: duration.reviewIntro, sky: nightScene.contrarrelojSky };
  const art = SCENES[key];
  return art === undefined ? null : { ...art, iconSize: () => GROUP_ICON, introMs: duration.sessionIntro, sky: nightScene.sessionSky };
}
