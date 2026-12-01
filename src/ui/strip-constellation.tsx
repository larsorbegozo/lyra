import { STRIP_ASPECT } from '@/core/constellation';

import { Constellation } from './constellation';

type ConstellationProps = Parameters<typeof Constellation>[0];

/** The stars of a strip of small constellations are drawn smaller than those of a chapter's card. */
const STRIP_STAR_SCALE = 0.75;

/**
 * A part's preview (design/DESIGN.md §9, "Inside a group, redesigned"): the constellation as a strip, 3:1, with smaller
 * stars. The same on the group's screen, on Home and on the results.
 */
export function StripConstellation(props: Omit<ConstellationProps, 'aspectRatio' | 'starScale'>) {
  return <Constellation {...props} aspectRatio={STRIP_ASPECT} starScale={STRIP_STAR_SCALE} />;
}
