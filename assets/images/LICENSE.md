# Images

The app icons, the favicon and `splash-icon.png` are drawn for Lyra by `draw-images.mjs` (`design/DESIGN.md` §5, §14
Start-up): the star of a Dominada word, with the geometry of `src/ui/star-mark.tsx`, and for the icons a halo and a few
small stars. They use no third-party artwork and are licensed to Lyra with the rest of the source code.

Since 6 December 2026 `icon.png` and `android-icon-foreground.png` are Lyra's head drawn by Lars, on the violet `#6F5CFF`;
they are his own art, licensed to Lyra like `assets/mascot/`. `icon.png` is flattened onto the violet (no alpha channel);
the foreground is padded to the Android adaptive icon's safe zone over a plain `#6F5CFF` background (`app.json`).
`android-icon-monochrome.png` and `favicon.png` are still the old star, and `draw-images.mjs` would overwrite the two
icons, so do not run it until it is updated.

Since 8 December 2026 `splash-icon.png` is Lyra's head at rest, the first frame of `assets/mascot/Lyra_Avatar.json`
(Lars's art, see `assets/mascot/LICENSE.md`), drawn by `draw-splash.mjs` with Skia's Skottie and the numbers in
`splash-art.json`.
