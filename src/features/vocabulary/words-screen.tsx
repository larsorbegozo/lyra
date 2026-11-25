import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WORD_STATES } from '@/core/learning';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { FilterChips } from '@/ui/filter-chips';
import { IconButton } from '@/ui/icon-button';
import { SearchField } from '@/ui/search-field';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { filterEntries } from './word-entries';
import type { StateFilter } from './word-entries';
import { useVocabulary } from './use-vocabulary';
import { WordRow } from './word-row';

const FILTERS: readonly StateFilter[] = ['all', ...WORD_STATES];

/**
 * Palabras (design/DESIGN.md §14, Learn): every word of the pack with its state, filtered by state and search. The
 * list is virtualized, so a pack of thousands of words scrolls as smoothly as one of hundreds.
 */
export function WordsScreen() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const vocabulary = useVocabulary(db);
  const [filter, setFilter] = useState<StateFilter>('all');
  const [search, setSearch] = useState('');

  const entries = vocabulary.status === 'ready' ? vocabulary.entries : null;
  const shown = useMemo(
    () => (entries === null ? [] : filterEntries(entries, filter, search)),
    [entries, filter, search],
  );
  const options = FILTERS.map((value) => ({ value, label: t(`words.filter.${value}`) }));
  const clearFilters = () => {
    setFilter('all');
    setSearch('');
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.header}>
        <View style={styles.title}>
          <ThemedText variant="display" accessibilityRole="header">
            {t('words.title')}
          </ThemedText>
          {entries !== null && (
            <ThemedText variant="caption" color="textMuted">
              {t('words.count', { count: entries.length })}
            </ThemedText>
          )}
        </View>
        <IconButton icon="close" accessibilityLabel={t('words.back')} onPress={() => router.back()} />
      </View>
      <View style={styles.controls}>
        <SearchField value={search} onChangeText={setSearch} placeholder={t('words.search')} />
        <FilterChips options={options} value={filter} onChange={setFilter} accessibilityLabel={t('words.filterBy')} />
      </View>

      {vocabulary.status === 'loading' && (
        <ThemedText variant="body" color="textMuted" style={styles.message}>
          {t('words.loading')}
        </ThemedText>
      )}
      {vocabulary.status === 'failed' && (
        <ThemedText variant="body" style={styles.message}>
          {t('words.failed')}
        </ThemedText>
      )}
      {entries !== null && (
        <FlatList
          data={shown}
          keyExtractor={(entry) => entry.word.id}
          renderItem={({ item }) => <WordRow entry={item} />}
          ItemSeparatorComponent={Separator}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + space.s6 }]}
          ListEmptyComponent={
            <View style={styles.empty}>
              <ThemedText variant="body" color="textMuted">
                {entries.length === 0 ? t('words.none') : t('words.noMatch')}
              </ThemedText>
              {entries.length > 0 && <Button variant="secondary" label={t('words.clear')} onPress={clearFilters} />}
            </View>
          }
        />
      )}
    </View>
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3,
    paddingHorizontal: screenGutter,
    paddingTop: space.s4,
  },
  title: { flex: 1 },
  controls: { gap: space.s3, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
  message: { paddingHorizontal: screenGutter },
  list: { flexGrow: 1, paddingHorizontal: screenGutter },
  separator: { height: space.s2 },
  empty: { gap: space.s4, paddingVertical: space.s6 },
});
