import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Arrive } from '@/ui/arrive';
import { authArt } from '@/ui/auth-art';
import { Button } from '@/ui/button';
import { MascotSlot } from '@/ui/mascot-slot';
import { screenGutter, space, ThemeProvider, useTheme, woodlandFoot } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The sketch's width; the scenery's offsets below are on it and scale with the screen. */
const SKETCH = 400;
/** The two clouds in the night, as the sketch places them. */
const CLOUDS = [
  { left: -8, top: 86, width: 158, mirrored: false },
  { left: 260, top: 14, width: 161, mirrored: true },
];
/** Where the cream cloud banks start, and where the text may start under them. */
const CREAM_TOP = 111;
const SKY_HEIGHT = 240;
/** Where the lantern and the books stand, from the left and from the woodland's foot. */
const LANTERN = { left: 272, bottom: 34 };
const BOOKS = { left: 318, bottom: 34 };
const LYRA = { left: 56, bottom: 18 };

interface WelcomeProps {
  onStart: () => void;
  onHaveAccount: () => void;
}

/**
 * The first step of onboarding (design/DESIGN.md §14): the night sky, the wordmark on cream, the way in and the way for a
 * returning learner, and Lyra resting on the hills. Its own layout instead of `StepFrame`, since its buttons are not at
 * the bottom. It scrolls when text is large enough that the blocks do not fit.
 */
export function Welcome(props: WelcomeProps) {
  const focused = useIsFocused();
  return (
    <ThemeProvider scheme="welcome">
      {/* The night is at the top. A screen covered by another stays mounted, so only while in view. */}
      {focused && <StatusBar style="light" />}
      <Page {...props} />
    </ThemeProvider>
  );
}

function Sky({ scale }: { scale: number }) {
  const { welcomeSky, cloud, creamClouds } = authArt;
  const width = SKETCH * scale;
  return (
    <View
      style={{ height: SKY_HEIGHT * scale }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={welcomeSky.source} style={[styles.art, { width, height: width / welcomeSky.ratio }]} />
      {CLOUDS.map((at) => (
        <Image
          key={at.left}
          source={cloud.source}
          style={[
            styles.art,
            {
              left: at.left * scale,
              top: at.top * scale,
              width: at.width * scale,
              height: (at.width * scale) / cloud.ratio,
              transform: [{ scaleX: at.mirrored ? -1 : 1 }],
            },
          ]}
        />
      ))}
      <Image
        source={creamClouds.source}
        style={[styles.art, { top: CREAM_TOP * scale, width, height: width / creamClouds.ratio }]}
      />
    </View>
  );
}

function Hills({ scale }: { scale: number }) {
  const { woodland, lantern, books } = authArt;
  const width = SKETCH * scale;
  return (
    <View
      style={{ height: width / woodland.ratio }}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Image source={woodland.source} style={[styles.art, { width, height: width / woodland.ratio }]} />
      <View style={[styles.art, { left: LYRA.left * scale, bottom: LYRA.bottom * scale }]}>
        <MascotSlot size="lg" pose="resting" />
      </View>
      {[
        { art: lantern, at: LANTERN },
        { art: books, at: BOOKS },
      ].map(({ art, at }) => (
        <Image
          key={at.left}
          source={art.source}
          style={[styles.art, { left: at.left * scale, bottom: at.bottom * scale, width: art.width, height: art.height }]}
        />
      ))}
    </View>
  );
}

function Page({ onStart, onHaveAccount }: WelcomeProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const scale = width / SKETCH;
  const { wordmark, sparkGold, sparkViolet } = authArt;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
      >
        <Sky scale={scale} />
        <View style={styles.middle}>
          <Arrive index={0}>
            <View style={styles.group}>
              <View style={styles.title}>
                <Image source={sparkGold.source} style={{ width: sparkGold.width, height: sparkGold.height }} />
                <Image
                  source={wordmark.source}
                  accessible
                  accessibilityRole="header"
                  accessibilityLabel={t('onboarding.appName')}
                  style={{ width: wordmark.width, height: wordmark.height }}
                />
                <Image source={sparkViolet.source} style={[styles.spark, { width: sparkViolet.width, height: sparkViolet.height }]} />
              </View>
              <ThemedText variant="heading" style={styles.centered}>
                {t('onboarding.tagline')}
              </ThemedText>
            </View>
          </Arrive>
          <Arrive index={1}>
            <View style={styles.group}>
              <Button variant="primary" large label={t('onboarding.start')} onPress={onStart} />
              <Button variant="secondary" large label={t('onboarding.haveAccount')} onPress={onHaveAccount} />
            </View>
          </Arrive>
        </View>
        <Hills scale={scale} />
        <View style={{ height: insets.bottom, backgroundColor: woodlandFoot }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flexGrow: 1 },
  art: { position: 'absolute' },
  middle: { flexGrow: 1, justifyContent: 'center', gap: space.s6, paddingHorizontal: screenGutter, paddingVertical: space.s4 },
  group: { gap: space.s3 },
  title: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: space.s3 },
  // Up and to the right of the last letter.
  spark: { alignSelf: 'flex-start' },
  centered: { textAlign: 'center' },
});
