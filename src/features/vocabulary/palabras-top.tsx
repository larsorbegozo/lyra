import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { FilterChips } from '@/ui/filter-chips';
import { FitText } from '@/ui/fit-text';
import { homeArt } from '@/ui/home-art';
import { IconButton } from '@/ui/icon-button';
import { PixelButton } from '@/ui/pixel-button';
import { SearchField } from '@/ui/search-field';
import { duration, exitDurationShare, space, useTheme } from '@/ui/theme';

import type { StateFilter } from './word-entries';

// The state chips fade in and out instead of popping (design/DESIGN.md §6); leaving is quicker than arriving.
const chipsIn = FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.System);
const chipsOut = FadeOut.duration(Math.round(duration.fast * exitDurationShare)).reduceMotion(ReduceMotion.System);

interface PalabrasTitleProps {
  /** The search and the state filter are out, behind the magnifier. */
  searchShown: boolean;
  onToggleSearch: () => void;
}

/** The header of Palabras' panel: the title and the magnifier that opens the search and the state filter. */
export function PalabrasTitle({ searchShown, onToggleSearch }: PalabrasTitleProps) {
  const { t } = useTranslation();
  const { text } = useTheme();
  const { book, wordsSearch } = homeArt;
  return (
    <View style={styles.titleRow}>
      <Image source={book.source} style={{ width: book.width, height: book.height }} />
      <View style={styles.title}>
        <FitText variant="title" accessibilityRole="header" style={{ fontFamily: text.panelTitle.fontFamily }}>
          {t('words.title')}
        </FitText>
      </View>
      <PixelButton
        icon={wordsSearch}
        accessibilityLabel={searchShown ? t('words.closeSearch') : t('words.openSearch')}
        accessibilityState={{ expanded: searchShown }}
        onPress={onToggleSearch}
      />
    </View>
  );
}

interface PalabrasSearchProps {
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
 * The search and the state filter, above the list and outside it, so the search keeps its focus while the list under it
 * changes from topics to words.
 */
export function PalabrasSearch(props: PalabrasSearchProps) {
  const { t } = useTranslation();
  const { filter, filtersShown } = props;
  return (
    <Animated.View entering={chipsIn} exiting={chipsOut} style={styles.top}>
      <View style={styles.searchRow}>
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
      </View>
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
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s4 },
  top: { gap: space.s3, paddingTop: space.s3, paddingHorizontal: space.s3 },
  title: { flex: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  search: { flex: 1 },
});
