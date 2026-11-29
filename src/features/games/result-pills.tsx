import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated from 'react-native-reanimated';

import type { Completed } from '@/core/quests';
import { achievementTitle, questTitle } from '@/features/quests/titles';
import { Icon } from '@/ui/icon';
import { radius, space, useTheme } from '@/ui/theme';
import type { Palette } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { usePop } from '@/ui/use-pop';

// The pills of a results screen: what was gained, completed or beaten.

/** The layout of a row of pills. */
export const pillRow = { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.s2 } as const;

/** The quests and achievements the session completed (design/DESIGN.md §14, Misiones). */
export function CompletedPills({ completed, celebrate }: { completed: Completed; celebrate: boolean }) {
  const { t } = useTranslation();
  const { style, pop } = usePop();
  const { quests, achievements } = completed;
  const achieved = achievements.length > 0;

  useEffect(() => {
    if (achieved && celebrate) pop();
  }, [achieved, celebrate, pop]);

  if (quests.length === 0 && !achieved) return null;
  return (
    <View style={styles.pills}>
      {quests.length > 0 && (
        <Pill label={t('quests.completed', { count: quests.length, title: questTitle(t, quests[0]) })} color="starText" checked />
      )}
      {achieved && (
        <Animated.View style={style}>
          <Pill
            label={t('quests.unlocked', { count: achievements.length, title: achievementTitle(t, achievements[0]) })}
            color="starText"
            checked
          />
        </Animated.View>
      )}
    </View>
  );
}

/** One thing the session gained, in the color of the state it is about (Aprendiendo for new words, Familiar for the rest). */
export function Pill({ label, color, checked = false }: { label: string; color: keyof Palette; checked?: boolean }) {
  const { colors, size } = useTheme();
  return (
    <View style={[styles.pill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {checked && <Icon name="check" color={colors.star} size={size.iconXs} />}
      <ThemedText variant="label" color={color} style={[styles.centered, styles.pillLabel]}>
        {label}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  pills: pillRow,
  centered: { textAlign: 'center' },
  pillLabel: { flexShrink: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s1,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: space.s4,
    paddingVertical: space.s2,
  },
});
