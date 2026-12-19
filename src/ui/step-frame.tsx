import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import scene from '../../assets/onboarding/scene.png';
import { IconButton } from '@/ui/icon-button';
import { MascotSlot } from '@/ui/mascot-slot';
import type { MascotPose } from '@/ui/mascot-poses';
import { ThemedText } from '@/ui/themed-text';
import { duration, onboardingFade, onboardingSky, screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';

const enter = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

/** The header of Lars's 390x844 reference: its height for its width, and where the ground lies, from its top. */
const HEADER = { height: 441 / 390, ground: 0.76 };
/** The scene's height for its width, and where its grass lies, from its top. */
const SCENE = { ratio: 1686 / 933, ground: 0.7 };
/** The clear space under Lyra's feet in her square box, as a share of its side. */
const LYRA_FLOOR = 0.14;
/** On a short screen the header gives room to what is below it. */
const HEADER_MAX_SHARE = 0.44;

/** The onboarding's night: its theme, its sky and a light status bar while the screen is the one in view. */
export function OnboardingNight({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider scheme="onboarding">
      <Night>{children}</Night>
    </ThemeProvider>
  );
}

function Night({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  // A screen covered by another stays mounted, so the light status bar is only asked for while this one is in view.
  const focused = useIsFocused();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background, experimental_backgroundImage: onboardingSky }]}>
      {focused && <StatusBar style="light" />}
      {children}
    </View>
  );
}

/** The valley and its observatory, with Lyra on the grass. */
export function ValleyHeader({ pose }: { pose?: MascotPose }) {
  const { width, height: screenHeight } = useWindowDimensions();
  const { size } = useTheme();
  const height = Math.min(width * HEADER.height, screenHeight * HEADER_MAX_SHARE);
  const art = width * SCENE.ratio;
  return (
    <View style={[styles.header, { height }]}>
      {/* The whole scene, slid up until its grass is where the header stands on it. */}
      <Image source={scene} style={[styles.art, { width, height: art, top: height * HEADER.ground - art * SCENE.ground }]} />
      <View style={[styles.fade, { height: height * 0.29, experimental_backgroundImage: onboardingFade }]} />
      {pose !== undefined && (
        <View style={[styles.lyra, { top: height * HEADER.ground - size.mascotHero * (1 - LYRA_FLOOR) }]}>
          <MascotSlot size="hero" pose={pose} />
        </View>
      )}
    </View>
  );
}

interface StepFrameProps {
  /** A new value fades the step in again. */
  step?: string;
  /** The picture at the top; the content starts under it. */
  header: ReactNode;
  /** Absent on the first step. */
  onBack?: () => void;
  /** The step's buttons, kept at the bottom within thumb reach. */
  actions: ReactNode;
  children?: ReactNode;
}

/**
 * The layout of one onboarding step: a picture, content that scrolls with it when it does not fit, a way back over it, and
 * the actions.
 */
export function StepFrame(props: StepFrameProps) {
  return (
    <OnboardingNight>
      <Step {...props} />
    </OnboardingNight>
  );
}

function Step({ step, header, onBack, actions, children }: StepFrameProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  return (
    <>
      <Animated.View key={step} entering={enter} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.scroll} bounces={false} overScrollMode="never">
          {header}
          <View style={styles.content}>{children}</View>
        </ScrollView>
        <View style={[styles.actions, { paddingBottom: space.s4 + insets.bottom }]}>{actions}</View>
      </Animated.View>
      {onBack !== undefined && (
        <View style={[styles.back, { top: insets.top + space.s2 }]}>
          <IconButton disc icon="chevronLeft" accessibilityLabel={t('onboarding.back')} onPress={onBack} />
        </View>
      )}
    </>
  );
}

/** A step's title and the line under it. */
export function StepTitle({ title, note }: { title: string; note?: string }) {
  return (
    <View style={styles.titles}>
      <ThemedText variant="display" accessibilityRole="header" style={styles.centered}>
        {title}
      </ThemedText>
      {note !== undefined && (
        <ThemedText variant="body" color="textMuted" style={styles.centered}>
          {note}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  titles: { gap: space.s2 },
  centered: { textAlign: 'center' },
  screen: { flex: 1 },
  header: { overflow: 'hidden' },
  art: { position: 'absolute' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  lyra: { position: 'absolute', alignSelf: 'center' },
  scroll: { flexGrow: 1 },
  content: { flexGrow: 1, gap: space.s4, paddingHorizontal: screenGutter, paddingVertical: space.s2 },
  actions: { gap: space.s3, paddingHorizontal: screenGutter, paddingTop: space.s2 },
  back: { position: 'absolute', left: screenGutter },
});
