import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { FilterChips } from '@/ui/filter-chips';
import { FitText } from '@/ui/fit-text';
import { homeArt } from '@/ui/home-art';
import { IconButton } from '@/ui/icon-button';
import { PixelButton } from '@/ui/pixel-button';
import { SearchField } from '@/ui/search-field';
import { duration, exitDurationShare, screenGutter, space, useTheme } from '@/ui/theme';

import type { StateFilter } from './word-entries';

// The state chips fade in and out instead of popping (design/DESIGN.md §6); leaving is quicker than arriving.
const chipsIn = FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.System);
const chipsOut = FadeOut.duration(Math.round(duration.fast * exitDurationShare)).reduceMotion(ReduceMotion.System);

interface PalabrasTopProps {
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
 * The top of Palabras (design/REDESIGN-2026-12.md): the title and the magnifier that
 * opens the search and the state filter. It stays put above the list, so the search keeps its focus while the list under it
 * changes from topics to words.
 */
export function PalabrasTop(props: PalabrasTopProps) {
  const { t } = useTranslation();
  const { text } = useTheme();
  const { filter, filtersShown, searchShown } = props;
  const { book, wordsSearch } = homeArt;
  return (
    <View style={styles.top}>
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
  top: { gap: space.s4, paddingTop: space.s3, paddingBottom: space.s3, paddingHorizontal: screenGutter },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  title: { flex: 1 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  search: { flex: 1 },
});
