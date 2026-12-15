import { router } from 'expo-router';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { palabrasSky, palabrasState, radius, size, space, stackedFontScale } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { shownTerm, shownTranslation } from '../vocabulary/word-text';
import type { WordEntry } from '../vocabulary/word-entries';

import familiarIcon from '../../../assets/words/group/familiar.png';
import learningIcon from '../../../assets/words/group/learning.png';

/** One word of a group's list (design/DESIGN.md §9, Inside a group): the term over its meaning, its state on the right. Opens the word. */
export function WordCard({ entry }: { entry: WordEntry }) {
  const { t } = useTranslation();
  const { word, state, due, toCheck } = entry;
  const tone = palabrasState[toCheck ? 'toCheck' : state];
  // A word to check is drawn as a new one, named apart.
  const shown = toCheck ? 'new' : state;
  const stateName = toCheck ? t('wordState.toCheck') : t(`wordState.${state}`);
  // At large system fonts the state moves under the word, so nothing is split to make room for it.
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const translation = shownTranslation(word);
  return (
    <PressDown
      large
      onPress={() => router.push({ pathname: '/words/[id]', params: { id: word.id } })}
      accessibilityRole="button"
      accessibilityLabel={t('words.rowLabel', { term: shownTerm(word), translation, state: stateName })}
      surfaceStyle={() => [
        styles.card,
        stacked && styles.stacked,
        { backgroundColor: palabrasSky.panel, experimental_backgroundImage: tone.gradient ?? undefined },
      ]}
    >
      <View style={!stacked && styles.words}>
        <ThemedText variant="bodyStrong" style={{ color: palabrasSky.cream }}>
          {shownTerm(word)}
        </ThemedText>
        <ThemedText variant="body" style={{ color: palabrasSky.muted }}>
          {translation}
        </ThemedText>
      </View>
      <View style={!stacked && styles.status}>
        <View style={styles.state}>
          <StateMark state={shown} color={tone.label} />
          <ThemedText variant="label" style={{ color: tone.label }}>
            {stateName}
          </ThemedText>
        </View>
        {due && (
          <ThemedText variant="caption" style={{ color: palabrasSky.due }}>
            {t('words.due')}
          </ThemedText>
        )}
      </View>
    </PressDown>
  );
}

/** Lars's pixel marks for the two states the video draws; the others keep the app's own icons. */
function StateMark({ state, color }: { state: WordEntry['state']; color: string }) {
  if (state === 'familiar') return <Image source={familiarIcon} style={styles.mark} />;
  if (state === 'learning') return <Image source={learningIcon} style={styles.mark} />;
  return <Icon name={state === 'mastered' ? 'stateMastered' : 'stateNew'} color={color} size={size.iconSm} />;
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s3,
    minHeight: size.listRowMin,
    paddingHorizontal: space.s4,
    paddingVertical: space.s2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: palabrasSky.border,
  },
  stacked: { flexDirection: 'column', alignItems: 'stretch', gap: space.s1 },
  words: { flex: 1 },
  status: { alignItems: 'flex-end', flexShrink: 0 },
  state: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  mark: { width: size.iconSm, height: size.iconSm },
});
