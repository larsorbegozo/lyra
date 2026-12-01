import { STRIP_ASPECT } from '@/core/constellation';

import { Constellation } from './constellation';

type ConstellationProps = Parameters<typeof Constellation>[0];

/** The stars of a strip of small constellations are drawn smaller than those of a chapter's card. */
const STRIP_STAR_SCALE = 0.75;
/** The summary's celebration is bigger than the strip: a card 2.5:1 and stars a little larger. */
const LARGE_ASPECT = 2.5;
const LARGE_STAR_SCALE = 0.9;

/**
 * A part's preview (design/DESIGN.md §9, "Inside a group, redesigned"): the constellation as a strip, 3:1, with smaller
 * stars; `large` is the summary's, 2.5:1. The same on the group's screen and on Home.
 */
export function StripConstellation({ large = false, ...props }: Omit<ConstellationProps, 'aspectRatio' | 'starScale'> & { large?: boolean }) {
  return (
    <Constellation
      {...props}
      aspectRatio={large ? LARGE_ASPECT : STRIP_ASPECT}
      starScale={large ? LARGE_STAR_SCALE : STRIP_STAR_SCALE}
    />
  );
}
