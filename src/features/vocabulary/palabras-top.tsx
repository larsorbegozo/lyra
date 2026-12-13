import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, ReduceMotion } from 'react-native-reanimated';

import { FitText } from '@/ui/fit-text';
import { homeArt } from '@/ui/home-art';
import { PixelButton } from '@/ui/pixel-button';
import { SearchField } from '@/ui/search-field';
import { duration, exitDurationShare, space, useTheme } from '@/ui/theme';

// The search fades in and out instead of popping (design/DESIGN.md §6); leaving is quicker than arriving.
const searchIn = FadeIn.duration(duration.fast).reduceMotion(ReduceMotion.System);
const searchOut = FadeOut.duration(Math.round(duration.fast * exitDurationShare)).reduceMotion(ReduceMotion.System);

interface PalabrasTitleProps {
  /** The search is out, behind the magnifier. */
  searchShown: boolean;
  onToggleSearch: () => void;
}

/** The header of Palabras' panel: the title and the magnifier that opens the search. */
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

/** The search, above the list and outside it, so it keeps its focus while the list under it changes from topics to words. */
export function PalabrasSearch({ search, onSearch }: { search: string; onSearch: (text: string) => void }) {
  const { t } = useTranslation();
  return (
    <Animated.View entering={searchIn} exiting={searchOut} style={styles.search}>
      <SearchField autoFocus value={search} onChangeText={onSearch} placeholder={t('words.search')} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  titleRow: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingHorizontal: space.s4 },
  title: { flex: 1 },
  search: { paddingTop: space.s3, paddingHorizontal: space.s3 },
});
