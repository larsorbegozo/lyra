# Images

The app icons and the favicon are drawn for Lyra by `draw-images.mjs` (`design/DESIGN.md` §5, §14
Start-up): the star of a Dominada word, with the geometry of `src/ui/star-mark.tsx`, and for the icons a halo and a few
small stars. They use no third-party artwork and are licensed to Lyra with the rest of the source code.

Since 13 December 2026 `icon.png` and `android-icon-foreground.png` are "02 Discovery" from Lars's `Lyra-App-Icons` set
(`1024/` and `Android/`), pixel art of Lyra generated for Lars from the design briefs in that set, under
the same terms as `assets/mascot/`.
`android-icon-monochrome.png` and `favicon.png` are still the old star, and `draw-images.mjs` would overwrite the two
icons, so do not run it until it is updated.
