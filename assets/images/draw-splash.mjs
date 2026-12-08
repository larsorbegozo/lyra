// Draws `splash-icon.png`, Lyra's head at rest as Home shows it (design/DESIGN.md §14, Start-up): `node assets/images/draw-splash.mjs`.
// The art is the first frame of `assets/mascot/Lyra_Avatar.json`, drawn by Skia's own Skottie (CanvasKit, already installed
// with react-native-skia), so the splash shows exactly the drawing the head lands on. `splash-art.json` holds the numbers
// the app reads too: the image's width in dp, and the window of the 512-unit composition the image shows.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = new URL('../../', import.meta.url);
const canvasKitDir = new URL('node_modules/canvaskit-wasm/bin/full/', root);
const CanvasKitInit = require(new URL('canvaskit.js', canvasKitDir).pathname);

const art = JSON.parse(readFileSync(new URL('splash-art.json', import.meta.url), 'utf8'));
const COMPOSITION = 512;
const PIXELS = 1024;
const scale = PIXELS / COMPOSITION;

const ck = await CanvasKitInit({ locateFile: (file) => new URL(file, canvasKitDir).pathname });
const animation = ck.MakeAnimation(readFileSync(new URL('assets/mascot/Lyra_Avatar.json', root), 'utf8'));
if (animation === null) throw new Error('Lyra_Avatar.json could not be read');
const [width, height] = animation.size();
if (width !== COMPOSITION || height !== COMPOSITION) throw new Error(`Expected a ${COMPOSITION} square, got ${width}x${height}`);

const surface = ck.MakeSurface(PIXELS, PIXELS);
const canvas = surface.getCanvas();
canvas.clear(ck.TRANSPARENT);
// Her head sits low in the composition, so the image starts `artTop` units down and her head is in its middle.
canvas.translate(0, -art.artTop * scale);
canvas.saveLayer();
animation.seekFrame(0);
animation.render(canvas, ck.LTRBRect(0, 0, PIXELS, PIXELS));
// Her neck fades out instead of ending in a flat cut, over the same stretch as on Home (`NECK_MASK` in src/ui/mascot-slot.tsx).
const fade = new ck.Paint();
fade.setBlendMode(ck.BlendMode.DstIn);
fade.setShader(
  ck.Shader.MakeLinearGradient(
    [0, art.neckFadeFrom * scale],
    [0, art.neckFadeTo * scale],
    [ck.Color(0, 0, 0, 1), ck.Color(0, 0, 0, 0)],
    null,
    ck.TileMode.Clamp,
  ),
);
canvas.drawRect(ck.LTRBRect(0, 0, PIXELS, PIXELS * 2), fade);
canvas.restore();

writeFileSync(new URL('splash-icon.png', import.meta.url), surface.makeImageSnapshot().encodeToBytes());
