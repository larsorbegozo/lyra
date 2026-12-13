import type { ReactNode } from 'react';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Today } from '@/features/home/use-today';
import { ArtBackdrop } from '@/ui/art-backdrop';
import { GRID_WIDTH, homeArt } from '@/ui/home-art';
import { nightScene, space, tabularNumbers } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The panel on the pack's grid: its width, the header band and the corner it cuts its content to. */
const PANEL_WIDTH = 414;
const HEADER_HEIGHT = 54;
const BOTTOM_HEIGHT = 22;
const CORNER = 20;
const BORDER = 2;
/** Where the fill starts inside the track, and how long it is when the zone is finished. */
const FILL = { x: 2, y: 1, width: 122 };

/** The room inside the panel for its content, at the normal text size, given the height left on screen. */
export function usePanelBody(available: number): { width: number; height: number } {
  const scale = useWindowDimensions().width / GRID_WIDTH;
  return { width: (PANEL_WIDTH - BORDER * 2) * scale, height: available - HEADER_HEIGHT * scale };
}

interface CoursePanelProps {
  /** The zone in view, from 0. */
  zone: number;
  parts: { done: number; total: number };
  /** Null until it is read. */
  today: Today | null;
  /** The path, scrolling under the panel's header. */
  children: ReactNode;
}

/**
 * The pixel panel around the path (design/DESIGN.md §14, Pixel-art Inicio): a header with the zone in view, its parts done
 * and today's goal, fixed in place, over the content.
 */
export function CoursePanel({ zone, parts, today, children }: CoursePanelProps) {
  const { t } = useTranslation();
  const scale = useWindowDimensions().width / GRID_WIDTH;
  const { panelTop, panelMiddle, panelBottom, book, track, fill, cap } = homeArt;
  const name = t('camino.zone', { number: zone + 1 });
  const partsLine = t('camino.zoneParts', { done: parts.done, count: parts.total });
  const goalLine =
    today === null ? null : t(today.answered < today.goal ? 'home.goalShort' : 'home.goalReached', { done: today.answered, goal: today.goal });
  const filled = FILL.width * (parts.total === 0 ? 0 : parts.done / parts.total);
  const sized = (art: { width: number; height: number }) => ({ width: art.width * scale, height: art.height * scale });

  return (
    <View style={[styles.panel, { width: PANEL_WIDTH * scale }]}>
      <ArtBackdrop source={panelTop.source} style={{ minHeight: HEADER_HEIGHT * scale }}>
        <View accessible accessibilityLabel={[name, partsLine, goalLine].filter(Boolean).join(', ')} style={styles.header}>
        <Image source={book.source} style={sized(book)} />
        <View style={styles.title}>
          <ThemedText variant="panelTitle">{name}</ThemedText>
          {goalLine === null ? null : (
            <ThemedText variant="speech" color="textMuted">
              {goalLine}
            </ThemedText>
          )}
        </View>
        <View style={styles.meter}>
          <ThemedText variant="speech" style={[styles.count, tabularNumbers]}>
            {partsLine}
          </ThemedText>
          <View style={sized(track)}>
            <Image source={track.source} style={sized(track)} />
            {filled > 0 && (
              <>
                <View style={[styles.fill, { left: FILL.x * scale, top: FILL.y * scale, width: filled * scale }]}>
                  <Image source={fill.source} style={sized(fill)} />
                </View>
                <Image source={cap.source} style={[styles.fill, sized(cap), { left: (FILL.x + Math.max(0, filled - cap.width)) * scale, top: FILL.y * scale }]} />
              </>
            )}
          </View>
        </View>
        </View>
      </ArtBackdrop>
      <View style={[styles.body, { marginHorizontal: BORDER * scale, marginBottom: BORDER * scale, borderBottomLeftRadius: CORNER * scale, borderBottomRightRadius: CORNER * scale }]}>
        {children}
      </View>
      {/* The frame's sides and bottom, over the content. */}
      <ArtBackdrop source={panelMiddle.source} style={[styles.side, { top: HEADER_HEIGHT * scale, bottom: BOTTOM_HEIGHT * scale }]} />
      <ArtBackdrop source={panelBottom.source} style={[styles.side, { bottom: 0, height: BOTTOM_HEIGHT * scale }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { flex: 1, alignSelf: 'center' },
  header: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s4, paddingVertical: space.s1 },
  title: { flex: 1 },
  meter: { alignItems: 'flex-end', gap: space.s1 },
  count: { color: nightScene.panelCount },
  fill: { position: 'absolute', overflow: 'hidden' },
  body: { flex: 1, overflow: 'hidden' },
  // `pointerEvents` as a style, so touches reach the path under the frame.
  side: { position: 'absolute', left: 0, width: '100%', pointerEvents: 'none' },
});
