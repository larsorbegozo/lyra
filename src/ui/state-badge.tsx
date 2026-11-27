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
}

// Icon and label are always shown together, never the icon alone (design/DESIGN.md §5, §11).
const looks = {
  new: { icon: 'star', color: 'textMuted' },
  learning: { icon: 'starHalf', color: 'primaryText' },
  familiar: { icon: 'starFilled', color: 'familiarText' },
  mastered: { icon: 'starMastered', color: 'starText' },
} as const satisfies Record<WordState, { icon: IconName; color: keyof Palette }>;

/** A word's learning state: its star and its name (Nueva, Aprendiendo, Familiar, Dominada). */
export function StateBadge({ state }: StateBadgeProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const look = looks[state];
  return (
    <View style={styles.badge}>
      <Icon name={look.icon} color={colors[look.color]} size={size.iconSm} />
      <ThemedText variant="label" color={look.color}>
        {t(`wordState.${state}`)}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
});
