import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { FlatList, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { ListRenderItemInfo } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { useAnimatedReaction, useAnimatedScrollHandler, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import type { SqlDatabase } from '@/data/sql-database';
import { ContrarrelojTile, useRunRecord } from '@/features/contrarreloj/home-tile';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useToday } from '@/features/home/use-today';
import type { Today } from '@/features/home/use-today';
import { PlacementOffer, usePlacementOffer } from '@/features/placement/placement-offer';
import { warmQuestHistory } from '@/features/quests/warm-quests';
import { useDatabase } from '@/features/startup/database-provider';
import { useRevealApp } from '@/features/startup/splash';
import { Button } from '@/ui/button';
import { ProgressBar } from '@/ui/progress-bar';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { useTabHeaderHeight } from '@/ui/tab-header-layout';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { CaminoBackdrop, zoneAt } from './camino-backdrop';
import { CaminoFog, FOG_HEIGHT } from './camino-fog';
import { layoutCamino, zoneRamp } from './camino-layout';
import { nodePosition } from './camino-geometry';
import { slotsOf } from './camino-model';
import type { Camino, CaminoSlice } from './camino-model';
import { CaminoSliceView } from './camino-slice';
import { loadCamino } from './load-camino';
import { RepasoTile, useRepasoWords } from './repaso-tile';

const AnimatedList = Animated.createAnimatedComponent(FlatList<CaminoSlice>);
const startSession = () => router.push('/session');
const openPart = (part: string) => router.push({ pathname: '/part-done', params: { part } });
/** The forks already shown on their own in this run of the app: the sheet opens itself once, then only on a tap. */
const shownForks = new Set<string>();
/** A part nearer the learner (lower on screen) paints over the line that reaches up into the part above it. */
const Cell = ({ index, style, ...rest }: React.ComponentProps<typeof View> & { index: number }) => (
  <View {...rest} style={[style, { zIndex: index }]} />
);
/** List header when there is no fog, on top of the tabs' header: room for the zone card and the last part's stars. */
const OPEN_HEADER = 140;
/** Room under the path for the Repaso and Contrarreloj tiles and the main button, so its start is never behind them. */
const DOCK_HEIGHT = 152;

function useCamino(db: SqlDatabase) {
  const load = useCallback(() => loadCamino(db), [db]);
  return useFocusLoad(load, 'The path');
}

/**
 * The Camino (docs/path-without-keys.md, design/REDESIGN-2026-12.md): the path of steps as a flat winding line of round
 * nodes, one canvas per part, the zones the learner
 * has reached and a fog band over the next. It is Inicio, so it also holds the ways into Repaso and Contrarreloj.
 */
export function CaminoScreen() {
  const { db } = useDatabase();
  const loaded = useCamino(db);
  const today = useToday(db);
  const repaso = useRepasoWords(db);
  const run = useRunRecord(db);
  const offer = usePlacementOffer(db);
  // The first session's results need every card worked out; this does it while Inicio is open, a little at a time.
  useEffect(() => warmQuestHistory(db), [db]);
  // The splash of a cold start stays until every piece of Inicio has its answer, so none is seen popping in.
  useRevealApp([loaded, today, repaso, run, offer].every((piece) => piece.status !== 'loading'));
  const { colors } = useTheme();
  const forkFrom = loaded.status === 'ready' ? (loaded.data?.forkFrom ?? null) : null;
  useFocusEffect(
    useCallback(() => {
      if (forkFrom === null || shownForks.has(forkFrom)) return;
      shownForks.add(forkFrom);
      openPart(forkFrom);
    }, [forkFrom]),
  );
  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {loaded.status === 'ready' && loaded.data !== null ? (
        <PathView camino={loaded.data} today={today.status === 'ready' ? today.data : null}>
          <PlacementOffer loaded={offer} />
          <View style={styles.practice}>
            <RepasoTile loaded={repaso} />
            <ContrarrelojTile loaded={run} />
          </View>
        </PathView>
      ) : (
        <Empty failed={loaded.status === 'failed'} />
      )}
    </View>
  );
}

function Empty({ failed }: { failed: boolean }) {
  const { t } = useTranslation();
  return (
    <View style={styles.empty}>
      <ThemedText variant="body" color="textMuted">
        {t(failed ? 'camino.failed' : 'camino.none')}
      </ThemedText>
    </View>
  );
}

/** `children` are docked over the bottom of the path, above its main button. */
function PathView({ camino, today, children }: { camino: Camino; today: Today | null; children: ReactNode }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const { width, height } = useWindowDimensions();
  const headerHeight = useTabHeaderHeight();
  const clearance = useTabBarClearance();
  const reduceMotion = useReducedMotion();
  const list = useRef<FlatList<CaminoSlice>>(null);
  const layout = useMemo(() => layoutCamino(camino.slices, camino.allOpen ? headerHeight + OPEN_HEADER : FOG_HEIGHT), [camino, headerHeight]);
  const ramp = useMemo(() => zoneRamp(layout), [layout]);
  const scrollY = useSharedValue(0);
  const [zone, setZone] = useState(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  useAnimatedReaction(
    () => Math.round(zoneAt(scrollY.value + height / 2, ramp)),
    (now, before) => {
      if (now !== before) scheduleOnRN(setZone, now);
    },
  );
  // Start with the next step a little below the middle of the screen, and follow it when it moves.
  const nextIndex = layout.items.findIndex((slice) => slice.hasNext);
  const nextSlice = layout.items[nextIndex];
  const nextNodeY =
    nextSlice === undefined
      ? 0
      : nodePosition(nextSlice.start, slotsOf(nextSlice), nextSlice.tiles.findIndex((tile) => tile.status === 'next'), width).cy;
  const target = Math.max(0, (layout.offsets[nextIndex] ?? 0) + nextNodeY - height * 0.5);
  const start = layout.offsets.reduce((found, offset, index) => (offset <= target ? index : found), 0);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    list.current?.scrollToOffset({ offset: target, animated: !reduceMotion });
  }, [target, reduceMotion]);
  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<CaminoSlice>) => <CaminoSliceView slice={item} width={width} animate={!reduceMotion} onStart={startSession} onOpenPart={openPart} />,
    [width, reduceMotion],
  );
  const next = camino.next;
  const progress = camino.zoneProgress[zone];
  const label = next === null ? null : next.kind === 'review' ? t('camino.startReview') : t('camino.startStepOf', { step: next.stepIndex + 1, steps: next.stepCount });
  return (
    <View style={StyleSheet.absoluteFill}>
      <CaminoBackdrop scrollY={scrollY} height={height} ramp={ramp} />
      <AnimatedList
        ref={list}
        onScroll={onScroll}
        scrollEventThrottle={16}
        data={layout.items}
        keyExtractor={(slice) => slice.id}
        renderItem={renderItem}
        CellRendererComponent={Cell}
        getItemLayout={(_, index) => ({ length: layout.heights[index]!, offset: layout.offsets[index]!, index })}
        initialScrollIndex={start}
        ListHeaderComponent={camino.allOpen ? <View style={{ height: headerHeight + OPEN_HEADER }} /> : <CaminoFog width={width} />}
        ListFooterComponent={<View style={{ height: clearance + DOCK_HEIGHT }} />}
        windowSize={5}
        maxToRenderPerBatch={3}
        initialNumToRender={5}
        showsVerticalScrollIndicator={false}
      />
      <View
        accessible
        accessibilityLabel={[
          t('camino.zone', { number: zone + 1 }),
          t('camino.zoneSteps', { done: progress?.done ?? 0, count: progress?.total ?? 0 }),
          today === null ? '' : t(today.answered < today.goal ? 'home.goalShort' : 'home.goalReached', { done: today.answered, goal: today.goal }),
        ].join(', ')}
        style={[styles.zone, { top: headerHeight + space.s2, backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.xl }]}
      >
        <View style={styles.zoneRow}>
          <ThemedText variant="label">{t('camino.zone', { number: zone + 1 })}</ThemedText>
          <ThemedText variant="caption" color="textMuted">
            {t('camino.zoneSteps', { done: progress?.done ?? 0, count: progress?.total ?? 0 })}
          </ThemedText>
        </View>
        <ProgressBar progress={progress === undefined || progress.total === 0 ? 0 : progress.done / progress.total} tone="primary" accessibilityLabel={t('camino.zone', { number: zone + 1 })} />
        {today === null ? null : (
          <ThemedText variant="caption" color="textMuted">
            {t(today.answered < today.goal ? 'home.goalShort' : 'home.goalReached', { done: today.answered, goal: today.goal })}
          </ThemedText>
        )}
      </View>
      <View pointerEvents="box-none" style={[styles.cta, { bottom: clearance }]}>
        {children}
        {label === null ? (
          <ThemedText variant="label" style={styles.done}>
            {t('camino.done')}
          </ThemedText>
        ) : (
          <Button variant="primary" large icon="arrowRight" label={label} onPress={startSession} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: screenGutter },
  zone: { position: 'absolute', left: screenGutter, right: screenGutter, borderWidth: 1, paddingHorizontal: space.s4, paddingVertical: space.s2, gap: space.s2 },
  zoneRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cta: { position: 'absolute', left: screenGutter, right: screenGutter, gap: space.s2 },
  practice: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2 },
  done: { textAlign: 'center' },
});
