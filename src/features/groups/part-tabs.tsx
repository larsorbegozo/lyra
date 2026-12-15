import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Icon } from '@/ui/icon';
import { palabrasSky, radius, size, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { Group } from './load-group';

/**
 * One tab per part on a single pixel panel (design/DESIGN.md §9): the part in view is lilac, the others are divided by a
 * thin line, a part the path has not reached carries a padlock. The only way to change part.
 */
export function PartTabs({ group, index, onChange }: { group: Group; index: number; onChange: (index: number) => void }) {
  const { t } = useTranslation();
  return (
    <View accessibilityRole="tablist" style={styles.bar}>
      {group.parts.map((part, place) => {
        const selected = place === index;
        const number = place + 1;
        return (
          <Pressable
            key={part.id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={t(part.open ? 'group.partOpen' : 'group.partClosed', { part: number })}
            onPress={() => onChange(place)}
            style={[styles.tab, selected && styles.selected]}
          >
            {/* The line sits at a tab's left edge, and goes where it would touch the filled one. */}
            {place > 0 && place !== index && place !== index + 1 && <View style={styles.divider} />}
            {!part.open && <Icon name="lock" color={selected ? palabrasSky.plum : palabrasSky.muted} size={size.iconSm} />}
            <ThemedText variant="label" style={{ color: selected ? palabrasSky.plum : palabrasSky.cream }}>
              {t('group.partShort', { part: number })}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: palabrasSky.panel, borderWidth: 1, borderColor: palabrasSky.border, borderRadius: radius.lg },
  tab: { flex: 1, minHeight: size.touchMin, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s1, borderRadius: radius.md },
  selected: { backgroundColor: palabrasSky.lilac },
  divider: { position: 'absolute', left: 0, top: space.s3, bottom: space.s3, width: 1, backgroundColor: palabrasSky.lilac },
});
