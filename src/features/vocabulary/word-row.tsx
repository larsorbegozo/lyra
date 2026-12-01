import { router } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { PressDown } from '@/ui/press-down';
import { StateBadge } from '@/ui/state-badge';
import { space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { shownTerm, shownTranslation } from './word-text';
import type { WordEntry } from './word-entries';

/** From this system font scale on, the state goes under the words instead of beside them. */
const STACKED_FONT_SCALE = 1.3;

/**
 * One word in the list: the term, its meaning and, when given, its group on the left, its state on the right. Opens the word's detail. At large
 * system fonts the state moves under them, so no word is split to make room for it.
 */
export function WordRow({ entry, group }: { entry: WordEntry; group?: string }) {
  const { t } = useTranslation();
  const { colors, radius, size } = useTheme();
  const { word, state, due, toCheck } = entry;
  const stateName = toCheck ? t('wordState.toCheck') : t(`wordState.${state}`);
  const stacked = useWindowDimensions().fontScale >= STACKED_FONT_SCALE;
  const translation = shownTranslation(word);

  return (
    <PressDown
      onPress={() => router.push({ pathname: '/words/[id]', params: { id: word.id } })}
      accessibilityRole="button"
      accessibilityLabel={
        group === undefined
          ? t('words.rowLabel', { term: shownTerm(word), translation, state: stateName })
          : t('words.rowLabelGroup', { term: shownTerm(word), translation, state: stateName, group })
      }
      surfaceStyle={() => [
        styles.row,
        stacked && styles.stacked,
        { minHeight: size.listRowMin, borderRadius: radius.md, backgroundColor: colors.surface },
      ]}
    >
      <View style={!stacked && styles.words}>
        <ThemedText variant="bodyStrong">{shownTerm(word)}</ThemedText>
        <ThemedText variant="body" color="textMuted">
          {translation}
        </ThemedText>
        {group !== undefined && (
          <ThemedText variant="caption" color="textMuted">
            {group}
          </ThemedText>
        )}
      </View>
      <View style={!stacked && styles.status}>
        <StateBadge state={state} toCheck={toCheck} />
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
  stacked: { flexDirection: 'column', alignItems: 'stretch', gap: space.s1 },
  words: { flex: 1 },
  status: { alignItems: 'flex-end', flexShrink: 0 },
});
