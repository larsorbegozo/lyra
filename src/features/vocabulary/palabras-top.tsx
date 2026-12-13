import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { ArtBackdrop } from '@/ui/art-backdrop';
import { FilterChips } from '@/ui/filter-chips';
import { FitText } from '@/ui/fit-text';
import { homeArt } from '@/ui/home-art';
import { IconButton } from '@/ui/icon-button';
import { PixelButton } from '@/ui/pixel-button';
import { SearchField } from '@/ui/search-field';
import { duration, exitDurationShare, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { StateFilter } from './word-entries';

// The state chips fade in and out instead of popping (design/DESIGN.md §6); leaving is quicker than arriving.
const chipsIn = FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.System);
const chipsOut = FadeOut.duration(Math.round(duration.fast * exitDurationShare)).reduceMotion(ReduceMotion.System);

interface PalabrasTopProps {
  /** Every word of every group: the pill beside the title. */
  total: number;
  /** The search and the state filter are out, behind the magnifier. */
  searchShown: boolean;
  onToggleSearch: () => void;
  search: string;
  onSearch: (text: string) => void;
  filter: StateFilter;
  onFilter: (filter: StateFilter) => void;
  filterOptions: { value: StateFilter; label: string }[];
  filtersShown: boolean;
  onToggleFilters: () => void;
  filterLabel: string;
}

/**
 * The top of Palabras (design/REDESIGN-2026-12.md): the title with the number of words and the magnifier that
 * opens the search and the state filter. It is the header of the one list, so the search keeps its focus while the list
 * under it changes from topics to words.
 */
export function PalabrasTop(props: PalabrasTopProps) {
  const { t } = useTranslation();
  const { size, text } = useTheme();
  const { filter, filtersShown, searchShown } = props;
  const { book, wordsTotal, wordsSearch } = homeArt;
  return (
    <View style={styles.top}>
      <View style={styles.titleRow}>
        <Image source={book.source} style={{ width: book.width, height: book.height }} />
        <View style={styles.title}>
          <FitText variant="title" accessibilityRole="header" style={{ fontFamily: text.panelTitle.fontFamily }}>
            {t('words.title')}
          </FitText>
        </View>
        <ArtBackdrop source={wordsTotal.source} style={{ height: wordsTotal.height }} contentStyle={styles.total}>
          <Image source={book.source} style={{ width: size.iconMd, height: size.iconMd }} />
          <ThemedText variant="speech" maxFontSizeMultiplier={1.3}>
            {t('words.total', { count: props.total })}
          </ThemedText>
        </ArtBackdrop>
        <PixelButton
          icon={wordsSearch}
          accessibilityLabel={searchShown ? t('words.closeSearch') : t('words.openSearch')}
          accessibilityState={{ expanded: searchShown }}
          onPress={props.onToggleSearch}
        />
      </View>
      {searchShown && (
        <Animated.View entering={chipsIn} exiting={chipsOut} style={styles.searchRow}>
          <View style={styles.search}>
            <SearchField autoFocus value={props.search} onChangeText={props.onSearch} placeholder={t('words.search')} />
          </View>
          <IconButton
            icon="filter"
            accessibilityLabel={props.filterLabel}
            active={filtersShown || filter !== 'all'}
            filled={filter !== 'all'}
            onPress={props.onToggleFilters}
          />
        </Animated.View>
      )}
      {filtersShown && (
        <Animated.View entering={chipsIn} exiting={chipsOut}>
          <FilterChips
            options={props.filterOptions}
            value={filter}
            onChange={props.onFilter}
            accessibilityLabel={t('words.filterBy')}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.s4, paddingTop: space.s3, paddingBottom: space.s4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  title: { flex: 1 },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s2,
    paddingHorizontal: space.s3,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  search: { flex: 1 },
});
