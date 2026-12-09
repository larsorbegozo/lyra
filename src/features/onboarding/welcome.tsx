import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Arrive } from '@/ui/arrive';
import { Button } from '@/ui/button';
import { MascotSlot } from '@/ui/mascot-slot';
import { iconViolet, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The hill is a circle this many times as wide as the screen, so only its top arc shows and it never looks flat. */
const HILL_WIDTH_RATIO = 1.4;
/** How much of each shape of the sky is cut off by the corner or the edge it sits on, as a share of its own size. */
const BIG_SHAPE_CUT = { left: 0.43, top: 0.5 };
const PLANET_CUT = 0.5;

interface WelcomeProps {
  onStart: () => void;
  onHaveAccount: () => void;
}

/**
 * The first step of onboarding (design/DESIGN.md §14): a headline, the way in and the way for a returning learner, and
 * Lyra peeking from behind a hill at the bottom. Its own layout instead of `StepFrame`, since its buttons are not at the
 * bottom. It scrolls when text is large enough that the blocks do not fit.
 */
export function Welcome({ onStart, onHaveAccount }: WelcomeProps) {
  const { t } = useTranslation();
  const { colors, size } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const hill = width * HILL_WIDTH_RATIO;
  const peek = size.welcomePeek + insets.bottom;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.sky, { paddingTop: insets.top + size.welcomeBigShape / 2 }]}>
          <View style={styles.shapes} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View
              style={[
                styles.shape,
                {
                  width: size.welcomeBigShape,
                  height: size.welcomeBigShape,
                  left: -size.welcomeBigShape * BIG_SHAPE_CUT.left,
                  top: -size.welcomeBigShape * BIG_SHAPE_CUT.top + insets.top,
                  backgroundColor: iconViolet,
                },
              ]}
            />
            <View
              style={[
                styles.shape,
                {
                  width: size.welcomeMoon,
                  height: size.welcomeMoon,
                  left: width * 0.52,
                  top: insets.top + space.s9,
                  backgroundColor: colors.star,
                },
              ]}
            />
            <View
              style={[
                styles.shape,
                {
                  width: size.welcomePlanet,
                  height: size.welcomePlanet,
                  right: -size.welcomePlanet * PLANET_CUT,
                  top: insets.top + space.s9 + size.welcomeMoon / 2,
                  backgroundColor: colors.starLearning,
                },
              ]}
            />
          </View>
          <Arrive index={0}>
            <View style={styles.copy}>
              <ThemedText variant="display" accessibilityRole="header">
                {t('onboarding.welcomeTitle')}
              </ThemedText>
              <ThemedText variant="body" color="textMuted">
                {t('onboarding.tagline')}
              </ThemedText>
            </View>
          </Arrive>
          <Arrive index={1}>
            <View style={styles.actions}>
              <Button variant="primary" label={t('onboarding.start')} onPress={onStart} />
              <Button variant="ghost" label={t('onboarding.haveAccount')} onPress={onHaveAccount} />
            </View>
          </Arrive>
        </View>
        <Arrive index={2}>
          <View
            style={[styles.peek, { height: peek }]}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <View style={[styles.lyra, { left: (width - size.mascotHome) / 2 }]}>
              <MascotSlot size="home" pose="happy" avatar />
            </View>
            <View
              style={[
                styles.shape,
                {
                  width: hill,
                  height: hill,
                  left: (width - hill) / 2,
                  top: size.welcomeHillTop,
                  backgroundColor: iconViolet,
                },
              ]}
            />
          </View>
        </Arrive>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1 },
  // Takes the room the peek leaves; the text sits at its bottom so the shapes above it have the rest.
  sky: { flexGrow: 1, justifyContent: 'flex-end', gap: space.s6, paddingHorizontal: screenGutter },
  shapes: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
  shape: { position: 'absolute', borderRadius: 9999 },
  copy: { gap: space.s2 },
  actions: { gap: space.s2 },
  // Not clipped: her glow reaches up past the top of the block, and clipping it would show the edge.
  peek: {},
  lyra: { position: 'absolute', top: -space.s8 },
});
