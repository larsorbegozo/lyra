import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { WordState } from '@/core/learning';

import { Icon } from './icon';
import type { IconName } from './icon';
import { size, space, useTheme } from './theme';
import type { Palette } from './theme';
import { ThemedText } from './themed-text';

interface StateBadgeProps {
  state: WordState;
  /** A new word still to be checked (it is before the start point): drawn as new, named apart. */
  toCheck?: boolean;
}

// Icon and label are always shown together, never the icon alone (design/DESIGN.md §5, §11).
const looks = {
  new: { icon: 'stateNew', color: 'textMuted' },
  learning: { icon: 'stateLearning', color: 'primaryText' },
  familiar: { icon: 'stateFamiliar', color: 'familiarText' },
  mastered: { icon: 'stateMastered', color: 'starText' },
} as const satisfies Record<WordState, { icon: IconName; color: keyof Palette }>;

/** A word's learning state: its star and its name (Nueva, Aprendiendo, Familiar, Dominada). */
export function StateBadge({ state, toCheck = false }: StateBadgeProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const look = looks[state];
  return (
    <View style={styles.badge}>
      <Icon name={look.icon} color={colors[look.color]} size={size.iconSm} />
      <ThemedText variant="label" color={look.color}>
        {toCheck ? t('wordState.toCheck') : t(`wordState.${state}`)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
});
