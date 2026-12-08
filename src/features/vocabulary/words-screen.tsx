import { useScrollToTop } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WORD_STATES } from '@/core/learning';
import { useTabLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { AmbientScope } from '@/ui/ambient-scope';
import { Button } from '@/ui/button';
import { FilterChips } from '@/ui/filter-chips';
import { IconButton } from '@/ui/icon-button';
import { SearchField } from '@/ui/search-field';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { duration, exitDurationShare, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { GroupPath } from './group-path';
import { loadPalabras } from './palabras';
import type { GroupTile } from './palabras';
import { PalabrasBand } from './palabras-band';
import { useBandSlide } from './use-band-slide';
import { filterEntries } from './word-entries';
import type { StateFilter } from './word-entries';
import { WordRow } from './word-row';

const FILTERS: readonly StateFilter[] = ['all', ...WORD_STATES];

// The state chips fade in and out instead of popping (design/DESIGN.md §6); leaving is quicker than arriving.
const chipsIn = FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.System);
const chipsOut = FadeOut.duration(Math.round(duration.fast * exitDurationShare)).reduceMotion(ReduceMotion.System);

/**
 * Palabras (design/DESIGN.md §14, Learn): a night band with Lyra and the learned count, the search, then a path with a
 * card per group; the word list covers the path while searching or filtering by state. Scrolling the path slides the band
 * up (a transform on the UI thread) and the search stays pinned. Both lists are virtualized. A pack without groups shows
 * the list alone.
 */
export function WordsScreen() {
  // The gold cards' glint pauses while another tab is in view.
  return (
    <AmbientScope retries>
      <Words />
    </AmbientScope>
  );
}

function Words() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const load = useCallback(() => loadPalabras(db, new Date()), [db]);
  const loaded = useTabLoad(load, 'The words');
  const [filter, setFilter] = useState<StateFilter>('all');
  const [filtersShown, setFiltersShown] = useState(false);
  const [search, setSearch] = useState('');
  const clearance = useTabBarClearance();
  const path = useRef<FlatList<GroupTile>>(null);
  const list = useRef<FlatList>(null);
  useScrollToTop(path);
  useScrollToTop(list);

  const palabras = loaded.status === 'ready' ? loaded.data : null;
  const grouped = palabras !== null && palabras.tiles.length > 0;
  const listing = palabras !== null && (!grouped || search.trim() !== '' || filter !== 'all');

  const { bandHeight, onBandLayout, onScroll, headerStyle } = useBandSlide(listing);
  const [controlsHeight, setControlsHeight] = useState(0);
  const measureControls = (event: LayoutChangeEvent) => setControlsHeight(event.nativeEvent.layout.height);

  const { shown, closedMatches } = useMemo(() => {
    if (palabras === null || !listing) return { shown: [], closedMatches: false };
    const matches = filterEntries(palabras.entries, filter, search);
    const listed = matches.filter((entry) => !palabras.closed.has(entry.word.id));
    return { shown: listed, closedMatches: listed.length < matches.length };
  }, [palabras, listing, filter, search]);

  const options = FILTERS.map((value) => ({ value, label: t(`words.filter.${value}`) }));
  const filterLabel =
    filter === 'all'
      ? t('words.filterBy')
      : t('words.filterOn', { label: t('words.filterBy'), filter: t(`words.filter.${filter}`) });
  const clearFilters = () => {
    setFilter('all');
    setSearch('');
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* The band slides up under the status bar's edge: the body clips it there. */}
      <View style={styles.body}>
        {grouped && (
          // The list covers the path instead of replacing it, so it comes back where it was. Not `display: 'none'`:
          // the canvases came back blank from it.
          <View
            style={styles.body}
            accessibilityElementsHidden={listing}
            importantForAccessibility={listing ? 'no-hide-descendants' : 'auto'}
          >
            <GroupPath
              ref={path}
              tiles={palabras.tiles}
              topInset={bandHeight + controlsHeight}
              bottomClearance={clearance}
              onScroll={onScroll}
            />
          </View>
        )}
        {listing && (
          <FlatList
            ref={list}
            style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}
            data={shown}
            keyExtractor={(entry) => entry.word.id}
            renderItem={({ item }) => <WordRow entry={item} group={palabras.groupOf.get(item.word.id)} />}
            ItemSeparatorComponent={Separator}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={[styles.list, { paddingTop: controlsHeight, paddingBottom: clearance }]}
            ListFooterComponent={
              closedMatches ? (
                <ThemedText variant="body" color="textMuted" style={styles.footer}>
                  {t('words.closedMatches')}
                </ThemedText>
              ) : undefined
            }
            ListEmptyComponent={
              closedMatches ? undefined : (
                <View style={styles.empty}>
                  <ThemedText variant="body" color="textMuted">
                    {palabras.entries.length === 0 ? t('words.none') : t('words.noMatch')}
                  </ThemedText>
                  {palabras.entries.length > 0 && (
                    <Button variant="secondary" label={t('words.clear')} onPress={clearFilters} />
                  )}
                </View>
              )
            }
          />
        )}
        {palabras === null && (
          <ThemedText
            variant="body"
            color={loaded.status === 'failed' ? 'text' : 'textMuted'}
            style={[styles.message, { paddingTop: controlsHeight }]}
          >
            {loaded.status === 'failed' ? t('words.failed') : t('words.loading')}
          </ThemedText>
        )}

        <Animated.View style={[styles.header, headerStyle]}>
          {grouped && (
            <View onLayout={onBandLayout}>
              <PalabrasBand learned={palabras.learned} total={palabras.total} />
            </View>
          )}
          <View onLayout={measureControls} style={[styles.controls, { backgroundColor: colors.background }]}>
            <View style={styles.searchRow}>
              <View style={styles.search}>
                <SearchField value={search} onChangeText={setSearch} placeholder={t('words.search')} />
              </View>
              <IconButton
                icon="filter"
                accessibilityLabel={filterLabel}
                active={filtersShown || filter !== 'all'}
                filled={filter !== 'all'}
                onPress={() => setFiltersShown((value) => !value)}
              />
            </View>
            {filtersShown && (
              <Animated.View entering={chipsIn} exiting={chipsOut}>
                <FilterChips
                  options={options}
                  value={filter}
                  onChange={setFilter}
                  accessibilityLabel={t('words.filterBy')}
                />
              </Animated.View>
            )}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { position: 'absolute', top: 0, left: 0, right: 0 },
  controls: { gap: space.s3, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  search: { flex: 1 },
  message: { paddingHorizontal: screenGutter },
  body: { flex: 1, overflow: 'hidden' },
  list: { flexGrow: 1, paddingHorizontal: screenGutter },
  separator: { height: space.s2 },
  footer: { paddingVertical: space.s4 },
  empty: { gap: space.s4, paddingVertical: space.s6 },
});
