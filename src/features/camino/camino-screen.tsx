import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { FlatList, Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { ListRenderItemInfo } from 'react-native';
import { useTranslation } from 'react-i18next';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedScrollHandler, useReducedMotion, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import valley from '../../../assets/video/valley.mp4';
import valleyStill from '../../../assets/video/valley.png';
import type { SqlDatabase } from '@/data/sql-database';
import { ContrarrelojButton, useRunRecord } from '@/features/contrarreloj/home-button';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useToday } from '@/features/home/use-today';
import type { Today } from '@/features/home/use-today';
import { PlacementOffer, usePlacementOffer } from '@/features/placement/placement-offer';
import { warmQuestHistory } from '@/features/quests/warm-quests';
import { useDatabase } from '@/features/startup/database-provider';
import { useRevealApp } from '@/features/startup/splash';
import { CornerButton } from '@/ui/corner-button';
import { useHeroHeight } from '@/ui/night-hero';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { AmbientVideo } from '@/ui/ambient-video';
import { homeArt } from '@/ui/home-art';
import { nightScene, radius, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { CaminoFog, FOG_HEIGHT } from './camino-fog';
import { CaminoHero } from './camino-hero';
import { directionTo, layoutCamino, zoneAt } from './camino-layout';
import { nodePosition } from './camino-geometry';
import type { Camino, CaminoSlice } from './camino-model';
import { CaminoSliceView } from './camino-slice';
import { CoursePanel, usePanelBody } from './course-panel';
import { loadCamino } from './load-camino';
import { useNodeArt } from './node-art';
import { RepasoButton, useRepasoWords } from './repaso-button';

const AnimatedList = Animated.createAnimatedComponent(FlatList<CaminoSlice>);
const openPart = (part: string) => router.push({ pathname: '/part-done', params: { part } });
/** The forks already shown on their own in this run of the app: the sheet opens itself once, */
const shownForks = new Set<string>();
/** A part further up the path paints over the line that reaches up to it from the part below. */
const Cell = ({ index, style, ...rest }: React.ComponentProps<typeof View> & { index: number }) => (
  <View {...rest} style={[style, { zIndex: -index }]} />
);
/** List header when there is no fog: room for the last part's stars. */
const OPEN_HEADER = 56;
/** Room under the path for the Repaso and Contrarreloj buttons, so its start is never behind them. */
const DOCK_HEIGHT = 104;
const NO_PARTS = { done: 0, total: 0 };
/** Under the tab pager's paging slop, so a sideways drag on the path is claimed here before the pager takes it. */
const SIDEWAYS_CLAIM = 10;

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
  const forkFrom = loaded.status === 'ready' ? (loaded.data?.forkFrom ?? null) : null;
  useFocusEffect(
    useCallback(() => {
      if (forkFrom === null || shownForks.has(forkFrom)) return;
      shownForks.add(forkFrom);
      openPart(forkFrom);
    }, [forkFrom]),
  );
  return (
    <View style={styles.screen}>
      {loaded.status === 'ready' && loaded.data !== null ? (
        <>
          <CaminoHero />
          <PathView camino={loaded.data} today={today.status === 'ready' ? today.data : null}>
            <PlacementOffer loaded={offer} />
            {repaso.status === 'ready' && repaso.data.taught > 0 ? (
              <View style={styles.dock}>
                <RepasoButton loaded={repaso} />
                <ContrarrelojButton loaded={run} />
              </View>
            ) : null}
          </PathView>
        </>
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

/** `children` are docked over the bottom of the path. */
function PathView({ camino, today, children }: { camino: Camino; today: Today | null; children: ReactNode }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const viewport = useWindowDimensions();
  const clearance = useTabBarClearance();
  // The path scrolls inside the panel, which takes what the hero and the tab bar leave.
  const { width, height } = usePanelBody(viewport.height - useHeroHeight() - clearance);
  const art = useNodeArt();
  // Does nothing: it only claims sideways drags on the path, so there they never change the tab (design/DESIGN.md §13).
  const noSideSwipe = usePanGesture({ activeOffsetX: [-SIDEWAYS_CLAIM, SIDEWAYS_CLAIM], failOffsetY: [-SIDEWAYS_CLAIM, SIDEWAYS_CLAIM] });
  const reduceMotion = useReducedMotion();
  const list = useRef<FlatList<CaminoSlice>>(null);
  const layout = useMemo(() => layoutCamino(camino.slices, camino.allOpen ? OPEN_HEADER : FOG_HEIGHT), [camino]);
  const [zone, setZone] = useState(0);
  // Start with the next step in the middle of what the buttons leave of the path, and follow it when it moves.
  const nextIndex = layout.items.findIndex((slice) => slice.hasNext);
  const nextSlice = layout.items[nextIndex];
  const nextNodeY =
    nextSlice === undefined
      ? 0
      : nodePosition(nextSlice.start, nextSlice.tiles.length, nextSlice.tiles.findIndex((tile) => tile.status === 'next'), width).cy;
  const target = Math.max(0, (layout.offsets[nextIndex] ?? 0) + nextNodeY - (height - DOCK_HEIGHT) / 2);
  const start = layout.offsets.reduce((found, offset, index) => (offset <= target ? index : found), 0);
  // `initialScrollIndex` only renders the right slices; this puts the node at its exact place on the first frame.
  const [opening] = useState(() => ({ x: 0, y: target }));
  // Starts where the list opens, so the button back is not there before the first scroll.
  const scrollY = useSharedValue(opening.y);
  // Which way the next step lies when it is scrolled out of view.
  const [away, setAway] = useState<'up' | 'down' | null>(null);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollY.value = event.contentOffset.y;
  });
  useAnimatedReaction(
    () => zoneAt(scrollY.value + height / 2, layout.boundaries),
    (now, before) => {
      if (now !== before) scheduleOnRN(setZone, now);
    },
  );
  const stepY = nextSlice === undefined ? null : (layout.offsets[nextIndex] ?? 0) + nextNodeY;
  useAnimatedReaction(
    () => (stepY === null ? null : directionTo(stepY, scrollY.value, height - DOCK_HEIGHT)),
    (now, before) => {
      if (now !== before) scheduleOnRN(setAway, now);
    },
    [stepY, height],
  );
  const scrollToStep = () => list.current?.scrollToOffset({ offset: target, animated: !reduceMotion });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    list.current?.scrollToOffset({ offset: target, animated: !reduceMotion });
  }, [target, reduceMotion]);
  const startSession = useCallback(
    (slice: CaminoSlice) => {
      const params =
        slice.kind === 'review'
          ? { icon: 'clock', name: t('camino.reviewTitle') }
          : { icon: slice.icon ?? 'plain', name: slice.groupTitle, number: slice.number };
      router.push({ pathname: '/session', params });
    },
    [t],
  );
  const renderItem = useCallback(
    ({ item }: ListRenderItemInfo<CaminoSlice>) => art === null ? null : <CaminoSliceView slice={item} width={width} art={art} animate={!reduceMotion} onStart={startSession} />,
    [width, art, reduceMotion, startSession],
  );
  // The video and the stars over it share the map's shape.
  const valleySize = { width, height: (width * homeArt.mapStars.height) / homeArt.mapStars.width };
  return (
    <View style={[styles.path, { paddingBottom: clearance }]}>
      <CoursePanel zone={zone} parts={camino.zoneProgress[zone] ?? NO_PARTS} today={today}>
        {/* The valley stays put behind the path; above it, the sky carries on in the color of its top row. */}
        <View style={styles.valley} pointerEvents="none">
          <AmbientVideo source={valley} poster={valleyStill} style={[styles.scenery, valleySize]} />
          <Image source={homeArt.mapStars.source} style={[styles.scenery, valleySize]} />
        </View>
        {art !== null && (
          <GestureDetector gesture={noSideSwipe}>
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
              contentOffset={opening}
              ListHeaderComponent={camino.allOpen ? <View style={{ height: OPEN_HEADER }} /> : <CaminoFog width={width} />}
              ListFooterComponent={<View style={{ height: DOCK_HEIGHT }} />}
              windowSize={5}
              maxToRenderPerBatch={3}
              initialNumToRender={5}
              showsVerticalScrollIndicator={false}
            />
          </GestureDetector>
        )}
        <View pointerEvents="box-none" style={styles.cta}>
          {away === null ? null : (
            <View style={[styles.dock, styles.jump, { borderColor: colors.star }]}>
              <CornerButton
                gold
                icon={away === 'up' ? 'chevronUp' : 'chevronDown'}
                label={t('camino.toStep')}
                hint={t('camino.toStepHint')}
                onPress={scrollToStep}
              />
            </View>
          )}
          {children}
          {camino.next === null ? (
            <ThemedText variant="label" style={styles.done}>
              {t('camino.done')}
            </ThemedText>
          ) : null}
        </View>
      </CoursePanel>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: nightScene.flatSky },
  path: { flex: 1 },
  valley: { ...StyleSheet.absoluteFill, backgroundColor: nightScene.panelSky },
  scenery: { position: 'absolute', left: 0, bottom: 0 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: screenGutter },
  cta: { position: 'absolute', left: space.s2, right: space.s2, bottom: space.s2, gap: space.s2 },
  // A night box that stands out from the valley. Only as wide as its buttons, so the path beside them still takes touches.
  dock: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: space.s4,
    padding: space.s2,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: nightScene.route,
    backgroundColor: nightScene.skyTop,
  },
  jump: { alignSelf: 'flex-end' },
  done: { textAlign: 'center' },
});
