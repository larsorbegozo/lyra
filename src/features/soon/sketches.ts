// What each "Pronto" screen sketches (design/DESIGN.md §13): plain shapes standing for the future screen. They are only
// ever seen blurred, so they hold no text and no data.

export type Tone = 'card' | 'ink' | 'accent' | 'star';

export interface Block {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
  tone: Tone;
}

const block = (x: number, y: number, width: number, height: number, tone: Tone, radius = 8): Block => ({
  x,
  y,
  width,
  height,
  radius,
  tone,
});

const rows = (count: number) => Array.from({ length: count }, (_, index) => index);

/** Three challenge cards, each with a title and a progress bar. */
const quests = (width: number): Block[] =>
  rows(3).flatMap((row) => {
    const top = row * 136;
    return [
      block(0, top, width, 120, 'card', 24),
      block(20, top + 20, 40, 40, row === 1 ? 'star' : 'accent', 20),
      block(76, top + 24, width * 0.5, 14, 'ink'),
      block(76, top + 46, width * 0.3, 10, 'ink'),
      block(20, top + 86, width - 40, 10, 'ink', 5),
      block(20, top + 86, (width - 40) * (0.7 - row * 0.2), 10, 'accent', 5),
    ];
  });

/** A division badge over a ranking of ten rows. */
const leagues = (width: number): Block[] => [
  block(width / 2 - 44, 0, 88, 88, 'star', 44),
  block(width / 2 - 64, 104, 128, 16, 'ink'),
  ...rows(10).flatMap((row) => {
    const top = 144 + row * 48;
    return [
      block(0, top, width, 40, 'card', 12),
      block(12, top + 8, 24, 24, row < 3 ? 'star' : 'accent', 12),
      block(48, top + 15, width * (0.5 - (row % 3) * 0.08), 10, 'ink'),
      block(width - 52, top + 15, 40, 10, 'ink'),
    ];
  }),
];

/** A row of friends over two match cards. */
const community = (width: number): Block[] => [
  ...rows(5).map((index) => block((index * (width - 56)) / 4, 0, 56, 56, index % 2 === 0 ? 'accent' : 'star', 28)),
  ...rows(2).flatMap((row) => {
    const top = 80 + row * 176;
    return [
      block(0, top, width, 160, 'card', 24),
      block(24, top + 24, 56, 56, 'accent', 28),
      block(width - 80, top + 24, 56, 56, 'star', 28),
      block(width / 2 - 28, top + 44, 56, 16, 'ink'),
      block(24, top + 108, width - 48, 32, 'accent', 16),
    ];
  }),
];

export const SKETCHES = { quests, leagues, community };

export type SoonFeature = keyof typeof SKETCHES;
