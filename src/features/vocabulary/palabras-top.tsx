import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { FilterChips } from '@/ui/filter-chips';
import { FitText } from '@/ui/fit-text';
import { Icon } from '@/ui/icon';
import { IconButton } from '@/ui/icon-button';
import { LyraSays } from '@/ui/lyra-says';
import { SearchField } from '@/ui/search-field';
import { duration, exitDurationShare, radius, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { StateFilter } from './word-entries';

// The state chips fade in and out instead of popping (design/DESIGN.md §6); leaving is quicker than arriving.
const chipsIn = FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.System);
const chipsOut = FadeOut.duration(Math.round(duration.fast * exitDurationShare)).reduceMotion(ReduceMotion.System);

interface PalabrasTopProps {
  /** Every word of every group: the chip beside the title. */
  total: number;
  /** Lyra and her line are for the list of topics; a search or a filter has the room for words. */
  showLyra: boolean;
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
 * The top of Palabras (design/REDESIGN-2026-12.md): Lyra with her line, the title with the number of words, then the
 * search and the state filter. It is the header of the one list, so the search keeps its focus while the list under it
 * changes from topics to words.
 */
export function PalabrasTop(props: PalabrasTopProps) {
  const { t } = useTranslation();
  const { colors, size } = useTheme();
  const { filter, filtersShown } = props;
  return (
    <View style={styles.top}>
      {props.showLyra && <LyraSays pose="curious" line={t('words.lyra')} />}
      <View style={styles.titleRow}>
        <View style={styles.title}>
          <Icon name="book" color={colors.starlight} size={size.iconLg} />
          <FitText variant="display" accessibilityRole="header" style={styles.titleText}>
            {t('words.title')}
          </FitText>
        </View>
        <View style={[styles.total, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Icon name="book" color={colors.primaryText} size={size.iconMd} />
          <ThemedText variant="label">{t('words.total', { count: props.total })}</ThemedText>
        </View>
      </View>
      <View style={styles.searchRow}>
        <View style={styles.search}>
          <SearchField value={props.search} onChangeText={props.onSearch} placeholder={t('words.search')} />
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
    </View>
  );
}

const styles = StyleSheet.create({
  top: { gap: space.s4, paddingBottom: space.s4 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s3 },
  title: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  titleText: { flexShrink: 1 },
  total: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s2,
    paddingHorizontal: space.s3,
    paddingVertical: space.s2,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  search: { flex: 1 },
});
