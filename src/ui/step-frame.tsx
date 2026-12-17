import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/ui/icon-button';
import { MascotSlot } from '@/ui/mascot-slot';
import type { MascotPose } from '@/ui/mascot-poses';
import { NightScreen } from '@/ui/night-screen';
import { duration, screenGutter, size, space } from '@/ui/theme';

const enter = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

interface StepFrameProps {
  /** A new value fades the step in again, while the scene behind it keeps playing. */
  step?: string;
  /** Lyra over the content, in this pose. */
  pose?: MascotPose;
  /** Absent on the first step. */
  onBack?: () => void;
  /** The step's buttons, kept at the bottom within thumb reach. */
  actions: ReactNode;
  children: ReactNode;
}

/**
 * The layout of one onboarding step, in the games' pixel look: a way back, content that scrolls when it does not fit, and
 * the actions.
 */
export function StepFrame({ step, pose, onBack, actions, children }: StepFrameProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <NightScreen seed="onboarding" look="game">
      <Animated.View key={step} entering={enter} style={[styles.screen, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          {onBack !== undefined && (
            <IconButton icon="chevronLeft" accessibilityLabel={t('onboarding.back')} onPress={onBack} />
          )}
        </View>
        <ScrollView contentContainerStyle={styles.content}>
          {pose !== undefined && (
            <View style={styles.mascot}>
              <MascotSlot size="hero" pose={pose} />
            </View>
          )}
          {children}
        </ScrollView>
        <View style={[styles.actions, { paddingBottom: space.s4 + insets.bottom }]}>{actions}</View>
      </Animated.View>
    </NightScreen>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // Keeps its height without a button, so every step's content starts at the same place.
  header: { height: size.touchMin, alignItems: 'flex-start', paddingHorizontal: space.s2 },
  content: { flexGrow: 1, gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
  mascot: { alignItems: 'center' },
  actions: { gap: space.s2, paddingHorizontal: screenGutter },
});
