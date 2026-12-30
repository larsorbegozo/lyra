import { Image, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import logo from '../../../assets/onboarding/logo.png';
import scene from '../../../assets/onboarding/scene.png';
import { hasLanguageName } from '@/i18n/language-name';
import { Arrive } from '@/ui/arrive';
import { Button } from '@/ui/button';
import { MascotSlot } from '@/ui/mascot-slot';
import { OnboardingNight } from '@/ui/step-frame';
import { screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The logo's width as a share of the screen's, and its width over its height. */
const LOGO = { share: 0.7, ratio: 720 / 324 };

interface WelcomeProps {
  /** The only language there is to learn, or null when there is none or more than one. */
  language: string | null;
  onStart: () => void;
  onHaveAccount: () => void;
}

/**
 * The first step of onboarding (design/DESIGN.md §14): the valley at night, the wordmark, Lyra resting on the grass, the way
 * in and the way for a returning learner. It scrolls when text is large enough that the blocks do not fit.
 */
export function Welcome(props: WelcomeProps) {
  return (
    <OnboardingNight>
      <Page {...props} />
    </OnboardingNight>
  );
}

function Page({ language, onStart, onHaveAccount }: WelcomeProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const logoWidth = width * LOGO.share;
  return (
    <>
      <Image source={scene} resizeMode="cover" style={[styles.scene, { width, height }]} />
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingTop: insets.top + space.s10, paddingBottom: space.s6 + insets.bottom }]}
        bounces={false}
        overScrollMode="never"
      >
        <Arrive index={0}>
          <View style={styles.title}>
            <Image
              source={logo}
              accessible
              accessibilityRole="header"
              accessibilityLabel={t('onboarding.appName')}
              style={{ width: logoWidth, height: logoWidth / LOGO.ratio }}
            />
            <ThemedText variant="label" style={styles.centered}>
              {language !== null && hasLanguageName(language)
                ? t('onboarding.tagline', { language: t(`languages.${language}`) })
                : t('onboarding.taglineAny')}
            </ThemedText>
          </View>
        </Arrive>
        {/* The pose draws her grass, lantern and books too. */}
        <View style={styles.lyra}>
          <MascotSlot size="home" pose="resting" />
        </View>
        <Arrive index={1}>
          <View style={styles.actions}>
            <Button variant="primary" large label={t('onboarding.start')} onPress={onStart} />
            <Button variant="secondary" large label={t('onboarding.haveAccount')} onPress={onHaveAccount} />
          </View>
        </Arrive>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  scene: { position: 'absolute', bottom: 0 },
  scroll: { flexGrow: 1, paddingHorizontal: screenGutter },
  title: { alignItems: 'center', gap: space.s4 },
  lyra: { flexGrow: 1, alignItems: 'center', justifyContent: 'flex-end', paddingVertical: space.s6 },
  actions: { gap: space.s3 },
  centered: { textAlign: 'center' },
});
