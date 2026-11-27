/** Straight up, the angle a star's first point is drawn at. */
export const UP = -Math.PI / 2;

/**
 * An SVG path of a star polygon around `center`,`center` (design/DESIGN.md §9): `points` points of radius `outer`, the
 * notches between them at `inner`, the first point at `firstAngle`. Shared by the sky's stars and the state icons, so a
 * state has one shape everywhere.
 */
export function pointedStar(points: number, outer: number, inner: number, firstAngle = UP, center = 0): string {
  const corners = Array.from({ length: points * 2 }, (_, i) => {
    const angle = firstAngle + (i * Math.PI) / points;
    const radius = i % 2 === 0 ? outer : inner;
    const at = (value: number) => (center + value * radius).toFixed(2);
    return `${at(Math.cos(angle))} ${at(Math.sin(angle))}`;
  });
  return `M${corners.join(' L')} Z`;
}
