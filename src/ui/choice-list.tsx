import { Image, StyleSheet, View } from 'react-native';
import type { ImageSourcePropType } from 'react-native';
import Animated from 'react-native-reanimated';

import { Icon } from './icon';
import { PressDown } from './press-down';
import { duration, space, useTheme } from './theme';
import { ThemedText } from './themed-text';

/** One card. `badge` is a short mark over the label, such as "Recomendado"; it only marks, it never decides. */
interface ChoiceOption<Value extends string> {
  value: Value;
  label: string;
  description?: string;
  /** A small drawing before the label. */
  image?: ImageSourcePropType;
  badge?: string;
}

interface ChoiceListProps<Value extends string> {
  options: readonly ChoiceOption<Value>[];
  /** Null while nothing is chosen. */
  value: Value | null;
  onChange: (value: Value) => void;
  /** What a screen reader says for the group. */
  accessibilityLabel: string;
}

/**
 * A few large choices, one per card, each with an optional line explaining it (design/DESIGN.md §11). The chosen one
 * shows a check, so it is never told apart by color alone.
 */
export function ChoiceList<Value extends string>({ options, value, onChange, accessibilityLabel }: ChoiceListProps<Value>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel} style={styles.list}>
      {options.map((option) => (
        <ChoiceCard
          key={option.value}
          option={option}
          selected={option.value === value}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

interface ChoiceCardProps {
  option: Omit<ChoiceOption<string>, 'value'>;
  selected: boolean;
  onPress: () => void;
}

function ChoiceCard({ option, selected, onPress }: ChoiceCardProps) {
  const { colors, radius, size } = useTheme();
  return (
    <PressDown
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={[option.badge, option.label, option.description].filter(Boolean).join('. ')}
      accessibilityState={{ checked: selected }}
      surfaceStyle={() => [
        styles.card,
        {
          minHeight: size.answerTileMinHeight,
          borderRadius: radius.lg,
          backgroundColor: selected ? colors.primarySoft : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
    >
      {option.image !== undefined && <Image source={option.image} style={{ width: size.iconLg, height: size.iconLg }} />}
      <View style={styles.text}>
        {option.badge !== undefined && (
          <View style={[styles.badge, { borderRadius: radius.pill, borderColor: colors.star }]}>
            <ThemedText variant="label" color="starText">
              {option.badge}
            </ThemedText>
          </View>
        )}
        <ThemedText variant="bodyStrong">{option.label}</ThemedText>
        {option.description !== undefined && (
          <ThemedText variant="caption" color="textMuted">
            {option.description}
          </ThemedText>
        )}
      </View>
      {/* The check's room is always there, so choosing never re-wraps the text; it fades in and out. */}
      <Animated.View
        style={{
          opacity: selected ? 1 : 0,
          transitionProperty: 'opacity',
          transitionDuration: duration.instant,
        }}
      >
        <Icon name="check" color={colors.primaryText} size={size.iconMd} />
      </Animated.View>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  list: { gap: space.s3 },
  card: { flexDirection: 'row', alignItems: 'center', gap: space.s3, padding: space.s4, borderWidth: 2 },
  text: { flex: 1, gap: space.s1 },
  badge: { alignSelf: 'flex-start', borderWidth: 1, paddingHorizontal: space.s2, paddingVertical: space.s1 },
});
