import { useState } from 'react';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useAnimatedReaction } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { CornerButton } from '@/ui/corner-button';
import { nightScene, radius, space, useTheme } from '@/ui/theme';

import { directionTo } from './camino-layout';

/** A night box that stands out from the valley. Only as wide as its buttons, so the path beside it still takes touches. */
export function Dock({ accent, children }: { accent?: string; children: ReactNode }) {
  return <View style={[styles.dock, accent === undefined ? null : [styles.end, { borderColor: accent }]]}>{children}</View>;
}

interface BackToStepProps {
  /** Where the next step is on the path, or null once every step is done. */
  stepY: number | null;
  scrollY: SharedValue<number>;
  /** How much of the path is in view above the docked buttons. */
  height: number;
  onPress: () => void;
}

/** The gold way back to the next step (design/DESIGN.md §14), shown while it is scrolled out of view. */
export function BackToStep({ stepY, scrollY, height, onPress }: BackToStepProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [away, setAway] = useState<'up' | 'down' | null>(null);
  useAnimatedReaction(
    () => (stepY === null ? null : directionTo(stepY, scrollY.value, height)),
    (now, before) => {
      if (now !== before) scheduleOnRN(setAway, now);
    },
    [stepY, height],
  );
  if (away === null) return null;
  return (
    <Dock accent={colors.star}>
      <CornerButton
        gold
        icon={away === 'up' ? 'chevronUp' : 'chevronDown'}
        label={t('camino.toStep')}
        hint={t('camino.toStepHint')}
        onPress={onPress}
      />
    </Dock>
  );
}

const styles = StyleSheet.create({
  dock: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: space.s4,
    padding: space.s2,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: nightScene.route,
    backgroundColor: nightScene.skyTop,
  },
  end: { alignSelf: 'flex-end' },
});
