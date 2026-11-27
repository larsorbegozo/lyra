import { StyleSheet, View } from 'react-native';

import { IconButton } from './icon-button';
import { space, tabularNumbers } from './theme';
import { ThemedText } from './themed-text';

interface TimeStepperProps {
  /** The time as the interface language writes it. */
  label: string;
  onEarlier: () => void;
  onLater: () => void;
  atEarliest: boolean;
  atLatest: boolean;
  earlierLabel: string;
  laterLabel: string;
}

/** A time of day moved in steps (design/DESIGN.md §11, TimeStepper). A screen reader hears the new time. */
export function TimeStepper({
  label,
  onEarlier,
  onLater,
  atEarliest,
  atLatest,
  earlierLabel,
  laterLabel,
}: TimeStepperProps) {
  return (
    <View style={styles.row}>
      <IconButton
        icon="chevronLeft"
        accessibilityLabel={earlierLabel}
        onPress={onEarlier}
        disabled={atEarliest}
      />
      <ThemedText variant="title" accessibilityLiveRegion="polite" style={[styles.time, tabularNumbers]}>
        {label}
      </ThemedText>
      <IconButton
        icon="chevronRight"
        accessibilityLabel={laterLabel}
        onPress={onLater}
        disabled={atLatest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s3 },
  time: { flex: 1, textAlign: 'center' },
});
