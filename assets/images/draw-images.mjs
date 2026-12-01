// Draws the app icons, the favicon and the splash star (design/DESIGN.md §5, §14 Start-up): `node assets/images/draw-images.mjs`.
// Artwork coordinates are a 100 by 100 square, the part of an icon the learner sees.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

// `sky` of the light palette, then `star` and `starlight` of the dark one (src/ui/theme/colors.ts).
const SKY = [0x1c, 0x1a, 0x3a];
const GOLD = [0xff, 0xd0, 0x6b];
const LIGHT = [0xed, 0xeb, 0xff];
const WHITE = [0xff, 0xff, 0xff];
const UP = -Math.PI / 2;

/** A four-pointed star as src/ui/pointed-star.ts draws it. */
const points = (cx, cy, outer, inner, first) =>
  Array.from({ length: 8 }, (_, i) => {
    const angle = first + (i * Math.PI) / 4;
    const reach = i % 2 === 0 ? outer : inner;
    return [cx + reach * Math.cos(angle), cy + reach * Math.sin(angle)];
  });
const inPolygon = (corners) => (x, y) =>
  corners.reduce((inside, [ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % corners.length];
    return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !inside : inside;
  }, false);

const polygon = (corners, color, alpha = 1) => ({ has: inPolygon(corners), color, alpha });
const disc = (cx, cy, radius, color, alpha = 1) => ({ has: (x, y) => Math.hypot(x - cx, y - cy) <= radius, color, alpha });

/** A Dominada word's star (level 3 of src/ui/star-mark.tsx, without its glow) centered on the artwork. */
function silhouette(radius, color, shortAlpha) {
  const unit = radius / 10;
  return [
    polygon(points(50, 50, 5.5 * unit, 1.6 * unit, UP + Math.PI / 4), color, shortAlpha),
    polygon(points(50, 50, 10 * unit, 2.6 * unit, UP), color),
  ];
}
const star = (radius) => [...silhouette(radius, GOLD, 0.8), disc(50, 50, 2.6 * (radius / 10), LIGHT, 0.85)];

// The icon's sky: a soft halo around the star and a few small stars.
const sky = [
  disc(50, 50, 34, GOLD, 0.08),
  disc(50, 50, 24, GOLD, 0.12),
  ...[
    [20, 28, 1.6],
    [78, 22, 1.1],
    [82, 70, 1.8],
    [26, 76, 1.1],
    [66, 84, 0.9],
  ].map(([x, y, radius]) => disc(x, y, radius, LIGHT, 0.6)),
];
const iconStar = star(31);
// Android tints this by its alpha alone, so a gap, not a color, sets the core apart.
const gap = disc(50, 50, 11);
const monochrome = [
  ...silhouette(31, WHITE, 1).map((shape) => ({ ...shape, has: (x, y) => shape.has(x, y) && !gap.has(x, y) })),
  disc(50, 50, 7, WHITE),
];

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

/**
 * Writes a square PNG of `size` pixels. `view` is the artwork square it shows as `[from, width]`; `fill` makes it opaque
 * (and drops the alpha channel, which iOS does not accept).
 */
function draw(file, size, shapes, { view = [0, 100], fill = null } = {}) {
  const samples = 4;
  const channels = fill ? 3 : 4;
  const row = size * channels + 1;
  const raw = Buffer.alloc(size * row);
  const [from, width] = view;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0, 0];
      for (let j = 0; j < samples; j++) {
        for (let i = 0; i < samples; i++) {
          const px = from + ((x + (i + 0.5) / samples) / size) * width;
          const py = from + ((y + (j + 0.5) / samples) / size) * width;
          let color = fill ?? [0, 0, 0];
          let alpha = fill ? 1 : 0;
          for (const shape of shapes) {
            if (!shape.has(px, py)) continue;
            const under = alpha * (1 - shape.alpha);
            const total = shape.alpha + under;
            color = color.map((value, k) => (shape.color[k] * shape.alpha + value * under) / total);
            alpha = total;
          }
          color.forEach((value, k) => (sum[k] += value * alpha));
          sum[3] += alpha;
        }
      }
      if (sum[3] === 0) continue;
      const at = y * row + 1 + x * channels;
      for (let k = 0; k < 3; k++) raw[at + k] = Math.round(sum[k] / sum[3]);
      if (!fill) raw[at + 3] = Math.round((sum[3] / samples ** 2) * 255);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head[8] = 8;
  head[9] = fill ? 2 : 6;
  writeFileSync(
    new URL(file, import.meta.url),
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', head),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]),
  );
}

// Android shows the middle 72 of an adaptive icon's 108, so its layers reach a quarter of the artwork past each edge.
const adaptive = { view: [-25, 150] };

draw('icon.png', 1024, [...sky, ...iconStar], { fill: SKY });
draw('favicon.png', 48, [...sky, ...iconStar], { fill: SKY });
draw('android-icon-background.png', 1024, sky, { ...adaptive, fill: SKY });
draw('android-icon-foreground.png', 1024, iconStar, adaptive);
draw('android-icon-monochrome.png', 1024, monochrome, adaptive);
// The splash shows the star alone, filling its image.
draw('splash-icon.png', 1024, star(500 / 10.24));
