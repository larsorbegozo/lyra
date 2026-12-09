import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Arrive } from '@/ui/arrive';
import { Button } from '@/ui/button';
import { MascotSlot } from '@/ui/mascot-slot';
import { iconViolet, radius, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The hill is a circle this many times as wide as the screen, so only its top arc shows and it never looks flat. */
const HILL_WIDTH_RATIO = 1.4;
/** How much of the big shape the corner cuts off, and of the planet the edge cuts off, as a share of their own size. */
const BIG_SHAPE_CUT = { left: 0.43, top: 0.5 };
const PLANET_CUT = 0.5;
/** Where the moon starts, as a share of the screen's width. */
const MOON_LEFT = 0.52;

/** One flat circle of the sky or the hill, placed by `position` (offsets from the screen's edges, in dp). */
function Disc({ diameter, color, position }: { diameter: number; color: string; position: ViewStyle }) {
  return (
    <View
      style={[
        styles.disc,
        { width: diameter, height: diameter, backgroundColor: color },
        position,
      ]}
    />
  );
}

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
  const moonTop = insets.top + space.s9;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.sky, { paddingTop: insets.top + size.welcomeBigShape / 2 }]}>
          <View style={styles.decoration} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Disc
              diameter={size.welcomeBigShape}
              color={iconViolet}
              position={{
                left: -size.welcomeBigShape * BIG_SHAPE_CUT.left,
                top: insets.top - size.welcomeBigShape * BIG_SHAPE_CUT.top,
              }}
            />
            <Disc diameter={size.welcomeMoon} color={colors.star} position={{ left: width * MOON_LEFT, top: moonTop }} />
            <Disc
              diameter={size.welcomePlanet}
              color={colors.starLearning}
              position={{ right: -size.welcomePlanet * PLANET_CUT, top: moonTop + size.welcomeMoon / 2 }}
            />
          </View>
          <Arrive index={0}>
            <View style={styles.group}>
              <ThemedText variant="display" accessibilityRole="header">
                {t('onboarding.welcomeTitle')}
              </ThemedText>
              <ThemedText variant="body" color="textMuted">
                {t('onboarding.tagline')}
              </ThemedText>
            </View>
          </Arrive>
          <Arrive index={1}>
            <View style={styles.group}>
              <Button variant="primary" label={t('onboarding.start')} onPress={onStart} />
              <Button variant="ghost" label={t('onboarding.haveAccount')} onPress={onHaveAccount} />
            </View>
          </Arrive>
        </View>
        <Arrive index={2}>
          {/* Not clipped: her glow reaches up past the top of the block, and clipping it would show the edge. */}
          <View
            style={{ height: size.welcomePeek + insets.bottom }}
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <View style={[styles.lyra, { left: (width - size.mascotHome) / 2 }]}>
              <MascotSlot size="home" pose="happy" avatar />
            </View>
            <Disc diameter={hill} color={iconViolet} position={{ left: (width - hill) / 2, top: size.welcomeHillTop }} />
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
  decoration: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden' },
  disc: { position: 'absolute', borderRadius: radius.pill },
  group: { gap: space.s2 },
  lyra: { position: 'absolute', top: -space.s8 },
});
