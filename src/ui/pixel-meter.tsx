import { Image, StyleSheet, View } from 'react-native';

import { artSize, homeArt } from './home-art';

/** Where the fill starts inside the track, and its full width, on the pack's grid. */
const FILL = { x: 2, y: 1, width: 122 };

/**
 * The pack's pixel progress bar, `fraction` full, drawn at `scale` times its own size (126 × 12). Decoration: what it
 * shows is written beside it.
 */
export function PixelMeter({ fraction, scale }: { fraction: number; scale: number }) {
  const { track, fill, cap } = homeArt;
  const filled = FILL.width * Math.min(1, Math.max(0, fraction));
  return (
    <View style={artSize(track, scale)}>
      <Image source={track.source} style={artSize(track, scale)} />
      {filled > 0 && (
        <>
          <View style={[styles.fill, { left: FILL.x * scale, top: FILL.y * scale, width: filled * scale }]}>
            <Image source={fill.source} style={artSize(fill, scale)} />
          </View>
          <Image
            source={cap.source}
            style={[styles.fill, artSize(cap, scale), { left: (FILL.x + Math.max(0, filled - cap.width)) * scale, top: FILL.y * scale }]}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { position: 'absolute', overflow: 'hidden' },
});
