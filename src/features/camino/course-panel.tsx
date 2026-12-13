import type { ReactNode } from 'react';
import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Today } from '@/features/home/use-today';
import { GRID_WIDTH, artSize, homeArt } from '@/ui/home-art';
import { nightScene, space, tabularNumbers } from '@/ui/theme';
import { PixelMeter } from '@/ui/pixel-meter';
import { PANEL_BORDER, PANEL_HEADER_HEIGHT, PANEL_WIDTH, PixelPanel } from '@/ui/pixel-panel';
import { ThemedText } from '@/ui/themed-text';

import { ZONE_SCENES } from './camino-scene';

/** The room inside the panel for its content, at the normal text size, given the height left on screen. */
export function usePanelBody(available: number): { width: number; height: number } {
  const scale = useWindowDimensions().width / GRID_WIDTH;
  return { width: (PANEL_WIDTH - PANEL_BORDER * 2) * scale, height: available - PANEL_HEADER_HEIGHT * scale };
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
  const { book } = homeArt;
  const name = t((ZONE_SCENES[zone] ?? ZONE_SCENES[0]).name);
  const partsLine = t('camino.zoneParts', { done: parts.done, count: parts.total });
  const goalLine =
    today === null ? null : t(today.answered < today.goal ? 'home.goalShort' : 'home.goalReached', { done: today.answered, goal: today.goal });

  return (
    <PixelPanel
      header={
        <View accessible accessibilityLabel={[name, partsLine, goalLine].filter(Boolean).join(', ')} style={styles.header}>
          <Image source={book.source} style={artSize(book, scale)} />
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
            <PixelMeter fraction={parts.total === 0 ? 0 : parts.done / parts.total} scale={scale} />
          </View>
        </View>
      }
    >
      {children}
    </PixelPanel>
  );
}

const styles = StyleSheet.create({
  header: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s4, paddingVertical: space.s1 },
  title: { flex: 1 },
  meter: { alignItems: 'flex-end', gap: space.s1 },
  count: { color: nightScene.panelCount },
});
