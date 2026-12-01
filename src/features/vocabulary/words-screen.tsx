import { useScrollToTop } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { ScrollViewInstance } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WORD_STATES } from '@/core/learning';
import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { FilterChips } from '@/ui/filter-chips';
import { IconButton } from '@/ui/icon-button';
import { ScreenHeader } from '@/ui/screen-header';
import { SearchField } from '@/ui/search-field';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { GroupTileCard } from './group-tile';
import { loadPalabras } from './palabras';
import type { GroupTile } from './palabras';
import { filterEntries } from './word-entries';
import type { StateFilter } from './word-entries';
import { WordRow } from './word-row';

const FILTERS: readonly StateFilter[] = ['all', ...WORD_STATES];

/** From this system font scale on, the tiles are one column, as tall as what they hold. */
const ONE_COLUMN_FONT_SCALE = 1.3;

/**
 * Palabras (design/DESIGN.md §14, Learn): a tile per group, and the word list while searching or filtering by state.
 * The list is virtualized, so a pack of thousands of words scrolls as smoothly as one of hundreds. A pack without groups
 * shows the list alone.
 */
export function WordsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const load = useCallback(() => loadPalabras(db, new Date()), [db]);
  const loaded = useFocusLoad(load, 'The words');
  const [filter, setFilter] = useState<StateFilter>('all');
  const [filtersShown, setFiltersShown] = useState(false);
  const [search, setSearch] = useState('');
  const clearance = useTabBarClearance();
  const grid = useRef<ScrollViewInstance>(null);
  const list = useRef<FlatList>(null);
  useScrollToTop(grid);
  useScrollToTop(list);

  const palabras = loaded.status === 'ready' ? loaded.data : null;
  const grouped = palabras !== null && palabras.tiles.length > 0;
  const listing = palabras !== null && (!grouped || search.trim() !== '' || filter !== 'all');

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
      <ScreenHeader title={t('words.title')} />
      <View style={styles.controls}>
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
          <FilterChips options={options} value={filter} onChange={setFilter} accessibilityLabel={t('words.filterBy')} />
        )}
      </View>

      {loaded.status === 'loading' && (
        <ThemedText variant="body" color="textMuted" style={styles.message}>
          {t('words.loading')}
        </ThemedText>
      )}
      {loaded.status === 'failed' && (
        <ThemedText variant="body" style={styles.message}>
          {t('words.failed')}
        </ThemedText>
      )}
      <View style={styles.body}>
        {grouped && (
          // The list covers the grid instead of replacing it, so it comes back where it was. Not `display: 'none'`:
          // the icons' canvases came back blank from it.
          <View
            style={styles.body}
            accessibilityElementsHidden={listing}
            importantForAccessibility={listing ? 'no-hide-descendants' : 'auto'}
          >
            <ScrollView
              ref={grid}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={[styles.grid, { paddingBottom: clearance }]}
            >
              <Sections tiles={palabras.tiles} />
            </ScrollView>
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
            contentContainerStyle={[styles.list, { paddingBottom: clearance }]}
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
      </View>
    </View>
  );
}

/** The groups with a part open, then the rest. A section with none is left out. */
function Sections({ tiles }: { tiles: readonly GroupTile[] }) {
  const { t } = useTranslation();
  const oneColumn = useWindowDimensions().fontScale >= ONE_COLUMN_FONT_SCALE;
  const sections = [
    { title: t('words.studying'), tiles: tiles.filter((tile) => tile.parts.some(Boolean)) },
    { title: t('words.toOpen'), tiles: tiles.filter((tile) => !tile.parts.some(Boolean)) },
  ];
  return sections
    .filter((section) => section.tiles.length > 0)
    .map((section) => (
      <View key={section.title} style={styles.section}>
        <ThemedText variant="label" color="textMuted" accessibilityRole="header">
          {section.title}
        </ThemedText>
        <View style={styles.tiles}>
          {section.tiles.map((tile) => (
            <View key={tile.id} style={oneColumn ? styles.wholeRow : styles.halfRow}>
              <GroupTileCard tile={tile} square={!oneColumn} />
            </View>
          ))}
        </View>
      </View>
    ));
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  controls: { gap: space.s3, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  search: { flex: 1 },
  message: { paddingHorizontal: screenGutter },
  grid: { gap: space.s5, paddingHorizontal: screenGutter },
  section: { gap: space.s3 },
  // Half the gap on each side of a tile, taken back at the edges, so two halves and their gap fill the row exactly.
  tiles: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -space.s1, rowGap: space.s2 },
  halfRow: { width: '50%', paddingHorizontal: space.s1 },
  wholeRow: { width: '100%', paddingHorizontal: space.s1 },
  body: { flex: 1 },
  list: { flexGrow: 1, paddingHorizontal: screenGutter },
  separator: { height: space.s2 },
  footer: { paddingVertical: space.s4 },
  empty: { gap: space.s4, paddingVertical: space.s6 },
});
