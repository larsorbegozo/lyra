// Draws `splash-icon.png`, the first frame of the splash animation (design/DESIGN.md §14, Start-up):
// `node assets/images/draw-splash.mjs`, after `assets/mascot/Lyra_Splash.json` changes.
// Drawn by Skia's own Skottie (CanvasKit, already installed with react-native-skia), so the native splash and the
// animation that takes over from it show the same drawing. The background layer is left out: `app.json` paints it.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = new URL('../../', import.meta.url);
const canvasKitDir = new URL('node_modules/canvaskit-wasm/bin/full/', root);
const CanvasKitInit = require(new URL('canvaskit.js', canvasKitDir).pathname);
const PIXELS = 1152;

const doc = JSON.parse(readFileSync(new URL('assets/mascot/Lyra_Splash.json', root), 'utf8'));
doc.layers = doc.layers.filter((layer) => layer.nm !== 'BG');

const ck = await CanvasKitInit({ locateFile: (file) => new URL(file, canvasKitDir).pathname });
const animation = ck.MakeAnimation(JSON.stringify(doc));
if (animation === null) throw new Error('Lyra_Splash.json could not be read');

const surface = ck.MakeSurface(PIXELS, PIXELS);
const canvas = surface.getCanvas();
canvas.clear(ck.TRANSPARENT);
animation.seekFrame(0);
animation.render(canvas, ck.LTRBRect(0, 0, PIXELS, PIXELS));
writeFileSync(new URL('splash-icon.png', import.meta.url), surface.makeImageSnapshot().encodeToBytes());
