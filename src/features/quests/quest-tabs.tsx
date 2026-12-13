import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import calendar from '../../../assets/home/topics/calendar.png';
import star from '../../../assets/quests/star.png';
import { PACK_ICONS } from '@/ui/pack-icons';
import { PressDown } from '@/ui/press-down';
import { gameRaised, nightScene, space, stackedFontScale, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

export const QUEST_TABS = ['daily', 'weekly', 'achievements'] as const;
export type QuestTab = (typeof QUEST_TABS)[number];

const ICONS: Record<QuestTab, number> = { daily: calendar, weekly: calendar, achievements: PACK_ICONS.trophy.still };

/** The header of Misiones' panel: its three tabs, on the games' raised colors (design/DESIGN.md §14, Misiones). */
export function QuestTabs({ value, onChange }: { value: QuestTab; onChange: (tab: QuestTab) => void }) {
  const { t } = useTranslation();
  const { radius, size, text } = useTheme();
  // At a large font the words need the whole tab.
  const stacked = useWindowDimensions().fontScale >= stackedFontScale;
  const labels: Record<QuestTab, string> = {
    daily: t('quests.tabs.daily'),
    weekly: t('quests.tabs.weekly'),
    achievements: t('quests.achievements'),
  };
  return (
    <View accessibilityRole="tablist" style={styles.row}>
      {QUEST_TABS.map((tab) => {
        const selected = tab === value;
        const { face, edge } = gameRaised[selected ? 'selected' : 'idle'];
        return (
          <PressDown
            key={tab}
            onPress={() => onChange(tab)}
            accessibilityRole="tab"
            accessibilityLabel={labels[tab]}
            accessibilityState={{ selected }}
            style={styles.tab}
            surfaceStyle={() => [
              styles.surface,
              {
                minHeight: size.touchMin,
                borderRadius: radius.lg,
                borderColor: edge,
                backgroundImage: `linear-gradient(to bottom, ${face[0]}, ${face[1]})`,
              },
            ]}
          >
            {!stacked && (
              <View>
                <Image source={ICONS[tab]} style={{ width: size.iconSm, height: size.iconSm }} />
                {tab === 'weekly' && <Image source={star} style={[styles.star, { width: size.iconXs, height: size.iconXs }]} />}
              </View>
            )}
            <View style={styles.label}>
              <ThemedText
                variant="label"
                // One line each: a long word shrinks rather than splits.
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{ fontFamily: text.panelTitle.fontFamily, color: selected ? nightScene.tabLabelActive : nightScene.tabLabel }}
              >
                {labels[tab]}
              </ThemedText>
            </View>
          </PressDown>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: space.s2, paddingHorizontal: space.s2, paddingVertical: space.s1 },
  tab: { flex: 1 },
  surface: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s1, paddingHorizontal: space.s1, borderWidth: 2 },
  label: { flexShrink: 1 },
  star: { position: 'absolute', right: -space.s1, bottom: -space.s1 },
});
