import { useScrollToTop } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { WORD_STATES } from '@/core/learning';
import { useTabLoad } from '@/features/data-loading/use-focus-load';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { homeArt } from '@/ui/home-art';
import { PixelPanel } from '@/ui/pixel-panel';
import { NightHero } from '@/ui/night-hero';
import type { Piece } from '@/ui/night-hero';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { useTabHeaderHeight } from '@/ui/tab-header-layout';
import { nightScene, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { loadPalabras, lyraLine } from './palabras';
import type { GroupTile, LyraLine } from './palabras';
import { PalabrasSearch, PalabrasTitle } from './palabras-top';
import { TopicRow } from './topic-row';
import { filterEntries } from './word-entries';
import type { StateFilter, WordEntry } from './word-entries';
import { WordRow } from './word-row';

const FILTERS: readonly StateFilter[] = ['all', ...WORD_STATES];

/** Where Lyra lies on her meadow (the pose brings her books and lantern) and her bubble, on the pack's grid. */
const LYRA = { center: 120, feet: 202 };
// Inicio's bubble, a little narrower so it stops short of the constellation; a long topic name grows it upward.
const BUBBLE: Piece = { art: { ...homeArt.speech, width: 160 }, x: 166, y: 66 };

/** What the one list holds: the topics, or the words a search or a filter finds. */
type Item = { kind: 'topic'; tile: GroupTile } | { kind: 'word'; entry: WordEntry; group: string | undefined };

const keyOf = (item: Item) => (item.kind === 'topic' ? `topic:${item.tile.id}` : item.entry.word.id);

/**
 * Palabras (design/DESIGN.md §14, Learn; design/REDESIGN-2026-12.md): Lyra, the title with the number of words, the search
 * and a row per topic, scrolling under the title. A search or a filter by state swaps the topics for the words found, in
 * the same virtualized list. A pack without topics shows the words alone.
 */
export function WordsScreen() {
  const { t } = useTranslation();
  const headerHeight = useTabHeaderHeight();
  const { db } = useDatabase();
  const load = useCallback(() => loadPalabras(db, new Date()), [db]);
  const loaded = useTabLoad(load, 'The words');
  const [filter, setFilter] = useState<StateFilter>('all');
  const [filtersShown, setFiltersShown] = useState(false);
  const [search, setSearch] = useState('');
  const [searchShown, setSearchShown] = useState(false);
  const clearance = useTabBarClearance();
  const list = useRef<FlatList<Item>>(null);
  useScrollToTop(list);

  const palabras = loaded.status === 'ready' ? loaded.data : null;
  const grouped = palabras !== null && palabras.tiles.length > 0;
  const listing = palabras !== null && (!grouped || search.trim() !== '' || filter !== 'all');

  const { items, closedMatches } = useMemo((): { items: Item[]; closedMatches: boolean } => {
    if (palabras === null) return { items: [], closedMatches: false };
    if (!listing) return { items: palabras.tiles.map((tile) => ({ kind: 'topic', tile })), closedMatches: false };
    const matches = filterEntries(palabras.entries, filter, search);
    const listed = matches.filter((entry) => !palabras.closed.has(entry.word.id));
    return {
      items: listed.map((entry) => ({ kind: 'word', entry, group: palabras.groupOf.get(entry.word.id) })),
      closedMatches: listed.length < matches.length,
    };
  }, [palabras, listing, filter, search]);

  const line: LyraLine = palabras === null ? { key: 'none' } : lyraLine(palabras);
  const filterLabel =
    filter === 'all'
      ? t('words.filterBy')
      : t('words.filterOn', { label: t('words.filterBy'), filter: t(`words.filter.${filter}`) });
  const clearFilters = () => {
    setFilter('all');
    setSearch('');
  };
  // Putting the search away also drops what it found: nothing filters the list that the learner cannot see.
  const toggleSearch = () => {
    if (searchShown) {
      clearFilters();
      setFiltersShown(false);
    }
    setSearchShown(!searchShown);
  };

  return (
    <View style={[styles.screen, listing && { paddingTop: headerHeight }]}>
      {!listing && <NightHero ground={nightScene.flatSky} pose="reading" line={t(`words.lyra.${line.key}`, line)} lyra={LYRA} bubble={BUBBLE} />}
      <View style={[styles.panel, { paddingBottom: clearance }]}>
        <PixelPanel header={<PalabrasTitle searchShown={searchShown} onToggleSearch={toggleSearch} />}>
          {searchShown && (
            <PalabrasSearch
              search={search}
              onSearch={setSearch}
              filter={filter}
              onFilter={setFilter}
              filterOptions={FILTERS.map((value) => ({ value, label: t(`words.filter.${value}`) }))}
              filtersShown={filtersShown}
              onToggleFilters={() => setFiltersShown((value) => !value)}
              filterLabel={filterLabel}
            />
          )}
          <FlatList
            ref={list}
            data={items}
            keyExtractor={keyOf}
            renderItem={({ item, index }) =>
              item.kind === 'topic' ? <TopicRow tile={item.tile} index={index} /> : <WordRow entry={item.entry} group={item.group} />
            }
            ItemSeparatorComponent={listing ? Separator : TopicSeparator}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={styles.list}
            ListFooterComponent={
              closedMatches ? (
                <ThemedText variant="body" color="textMuted" style={styles.footer}>
                  {t('words.closedMatches')}
                </ThemedText>
              ) : undefined
            }
            ListEmptyComponent={
              palabras === null ? (
                <ThemedText variant="body" color={loaded.status === 'failed' ? 'text' : 'textMuted'}>
                  {loaded.status === 'failed' ? t('words.failed') : t('words.loading')}
                </ThemedText>
              ) : (
                <View style={styles.empty}>
                  <ThemedText variant="body" color="textMuted">
                    {palabras.entries.length === 0 ? t('words.none') : t('words.noMatch')}
                  </ThemedText>
                  {palabras.entries.length > 0 && <Button variant="secondary" label={t('words.clear')} onPress={clearFilters} />}
                </View>
              )
            }
          />
        </PixelPanel>
      </View>
    </View>
  );
}

const Separator = () => <View style={styles.separator} />;
const TopicSeparator = () => <View style={styles.topicSeparator} />;

const styles = StyleSheet.create({
  // Flat, over the night scene the tabs share: the pack's list has no mountains or pines behind it.
  screen: { flex: 1, backgroundColor: nightScene.flatSky },
  panel: { flex: 1 },
  list: { flexGrow: 1, padding: space.s3 },
  separator: { height: space.s3 },
  topicSeparator: { height: space.s2 },
  footer: { paddingVertical: space.s4 },
  empty: { gap: space.s4, paddingVertical: space.s6 },
});
