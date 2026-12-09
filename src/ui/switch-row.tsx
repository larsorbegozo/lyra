import { StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import type { IconName } from './icon';
import { SettingRow } from './setting-row';
import { duration, useTheme } from './theme';
import type { CategoryColorKey } from './theme';

interface SwitchRowProps {
  icon: IconName;
  tone: CategoryColorKey;
  title: string;
  /** One line saying what the setting does. */
  note: string;
  on: boolean;
  onChange: (on: boolean) => void;
  /** Controls that belong to the setting while it is on, under the row (the reminder's time). */
  below?: React.ReactNode;
}

/** A setting that is on or off (design/DESIGN.md §11). The whole row toggles it and is read as one switch. */
export function SwitchRow({ icon, tone, title, note, on, onChange, below }: SwitchRowProps) {
  return (
    <SettingRow
      icon={icon}
      tone={tone}
      title={title}
      note={note}
      onPress={() => onChange(!on)}
      accessibilityRole="switch"
      accessibilityLabel={`${title}. ${note}`}
      accessibilityState={{ checked: on }}
      below={below}
      // Only a picture of the state: the row takes the touch and speaks for it.
      trailing={
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.picture}>
          <SwitchPicture on={on} />
        </View>
      }
    />
  );
}

const TRACK_WIDTH = 52;
const TRACK_HEIGHT = 32;
const THUMB = 24;
const INSET = (TRACK_HEIGHT - THUMB) / 2;

/**
 * The switch drawn by us, not the system's: the system one showed a square shadow behind its thumb on Android (Lars,
 * 9 December 2026). The thumb's side carries the state, so it never depends on color alone.
 */
function SwitchPicture({ on }: { on: boolean }) {
  const { colors, radius } = useTheme();
  const reduceMotion = useReducedMotion();
  const time = reduceMotion ? 0 : duration.base;
  return (
    <Animated.View
      style={[
        styles.track,
        {
          borderRadius: radius.pill,
          backgroundColor: on ? colors.primary : colors.surfaceSunken,
          borderColor: on ? colors.primary : colors.textMuted,
          transitionProperty: ['backgroundColor', 'borderColor'],
          transitionDuration: time,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.thumb,
          {
            borderRadius: radius.pill,
            backgroundColor: on ? colors.onPrimary : colors.textMuted,
            transform: [{ translateX: on ? TRACK_WIDTH - THUMB - INSET * 2 : 0 }],
            transitionProperty: ['transform', 'backgroundColor'],
            transitionDuration: time,
          },
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  picture: { alignItems: 'center' },
  // The border is inside the track's size, so the thumb's inset is measured from it.
  track: { width: TRACK_WIDTH, height: TRACK_HEIGHT, borderWidth: 2, justifyContent: 'center', paddingHorizontal: INSET - 2 },
  thumb: { width: THUMB, height: THUMB },
});
