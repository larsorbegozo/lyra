import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PressDown } from '@/ui/press-down';
import { StateBadge } from '@/ui/state-badge';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { WordEntry } from './word-entries';

/** One word in the list: the term and its meaning on the left, its state on the right. Opens the word's detail. */
export function WordRow({ entry }: { entry: WordEntry }) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const { word, state, due } = entry;
  const translation = word.translations.join(' / ');

  return (
    <PressDown
      onPress={() => router.push({ pathname: '/words/[id]', params: { id: word.id } })}
      accessibilityRole="button"
      accessibilityLabel={t('words.rowLabel', { term: word.term, translation, state: t(`wordState.${state}`) })}
      surfaceStyle={() => [
        styles.row,
        { minHeight: size.listRowMin, borderRadius: radius.md, backgroundColor: colors.surface },
      ]}
    >
      <View style={styles.words}>
        <ThemedText variant="bodyStrong">{word.term}</ThemedText>
        <ThemedText variant="body" color="textMuted">
          {translation}
        </ThemedText>
      </View>
      <View style={styles.status}>
        <StateBadge state={state} />
        {due && (
          <ThemedText variant="caption" color="primaryText">
            {t('words.due')}
          </ThemedText>
        )}
      </View>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3,
    paddingHorizontal: space.s4,
    paddingVertical: space.s3,
  },
  words: { flex: 1 },
  status: { alignItems: 'flex-end', flexShrink: 0 },
});
