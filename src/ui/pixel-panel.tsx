import type { ReactNode } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

import { ArtBackdrop } from '@/ui/art-backdrop';
import { GRID_WIDTH, homeArt } from '@/ui/home-art';

/** The panel on the pack's grid: its width, the header band and the corner it cuts its content to. */
export const PANEL_WIDTH = 414;
export const PANEL_HEADER_HEIGHT = 54;
export const PANEL_BORDER = 2;
const BOTTOM_HEIGHT = 22;
const CORNER = 20;

/** The pixel frame of a night tab (design/DESIGN.md §14): a header fixed in place over content that scrolls under it. */
export function PixelPanel({ header, children }: { header: ReactNode; children: ReactNode }) {
  const scale = useWindowDimensions().width / GRID_WIDTH;
  const { panelTop, panelMiddle, panelBottom } = homeArt;
  return (
    <View style={[styles.panel, { width: PANEL_WIDTH * scale }]}>
      <ArtBackdrop source={panelTop.source} style={{ minHeight: PANEL_HEADER_HEIGHT * scale }}>
        {header}
      </ArtBackdrop>
      <View
        style={[
          styles.body,
          { marginHorizontal: PANEL_BORDER * scale, marginBottom: PANEL_BORDER * scale, borderBottomLeftRadius: CORNER * scale, borderBottomRightRadius: CORNER * scale },
        ]}
      >
        {children}
      </View>
      {/* The frame's sides and bottom, over the content. */}
      <ArtBackdrop source={panelMiddle.source} style={[styles.side, { top: PANEL_HEADER_HEIGHT * scale, bottom: BOTTOM_HEIGHT * scale }]} />
      <ArtBackdrop source={panelBottom.source} style={[styles.side, { bottom: 0, height: BOTTOM_HEIGHT * scale }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, alignSelf: 'center' },
  body: { flex: 1, overflow: 'hidden' },
  // `pointerEvents` as a style, so touches reach the content under the frame.
  side: { position: 'absolute', left: 0, width: '100%', pointerEvents: 'none' },
});
