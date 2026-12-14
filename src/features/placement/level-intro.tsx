import { router } from 'expo-router';
import { useCallback } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { loadCurrentLanguage } from '@/features/languages/language-menu';
import { languageName } from '@/features/languages/language-name';
import { useDatabase } from '@/features/startup/database-provider';
import { TwinklingStars } from '@/ui/ambient-art';
import { Button } from '@/ui/button';
import { Card } from '@/ui/card';
import { EdgeFades } from '@/ui/edge-fades';
import { levelArt } from '@/ui/profile-art';
import { ProfilePage } from '@/ui/profile-page';
import { screenGutter, space, ThemeProvider } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

/** The width, in dp, the landscape was laid out on; every piece scales with the screen from it. */
const HERO_WIDTH = 412;
const HERO_HEIGHT = 230;
const ICON = 36;

/** The valley under the stars and the moon, cut to the sky and the observatory. */
function Landscape() {
  const { width } = useWindowDimensions();
  const scale = width / HERO_WIDTH;
  const layer = { position: 'absolute', left: 0, width, height: 364.232 * scale } as const;
  return (
    <View style={{ width, height: HERO_HEIGHT * scale, overflow: 'hidden' }}>
      <Image source={levelArt.valley} style={[layer, { top: -134 * scale }]} />
      <TwinklingStars width={width} top={-15 * scale} />
      <Image
        source={levelArt.moon}
        style={{ position: 'absolute', left: 54 * scale, top: 25 * scale, width: 103 * scale, height: 79.46 * scale }}
      />
      <EdgeFades />
    </View>
  );
}

function Step({ art, title, body }: { art: number; title: string; body: string }) {
  return (
    <View accessible style={styles.step}>
      <Image source={art} resizeMode="contain" style={styles.icon} />
      <View style={styles.stepText}>
        <ThemedText variant="bodyStrong">{title}</ThemedText>
        <ThemedText variant="label" color="textMuted">
          {body}
        </ThemedText>
      </View>
    </View>
  );
}

/** What the test is for and what it does, before it starts (design/DESIGN.md §14, "Prueba de nivel"). */
export function LevelIntro({ onTest }: { onTest: () => void }) {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const load = useCallback(() => loadCurrentLanguage(db), [db]);
  const loaded = useFocusLoad(load, 'The language');
  const target = loaded.status === 'ready' ? loaded.data?.targetLanguage : undefined;

  return (
    <ProfilePage title={t('level.title')} closeLabel={t('level.back')} onClose={() => router.back()} contentStyle={styles.content}>
      <Landscape />
      <View style={styles.body}>
        <View style={styles.heading}>
          <ThemedText variant="display" accessibilityRole="header" style={styles.centered}>
            {t('level.question')}
          </ThemedText>
          <ThemedText variant="body" color="textMuted" style={styles.centered}>
            {t('level.note')}
          </ThemedText>
        </View>
        <Card title={t('level.how')}>
          <Step
            art={levelArt.books}
            title={t('level.vocabulary')}
            body={target === undefined ? '' : t('level.vocabularyNote', { language: languageName(t, target) })}
          />
          <Step art={levelArt.path} title={t('level.path')} body={t('level.pathNote')} />
          <Step art={levelArt.check} title={t('level.keep')} body={t('level.keepNote')} />
        </Card>
        <View style={styles.actions}>
          {/* The sign-in look's button: the light lilac one of the reference. */}
          <ThemeProvider scheme="signIn">
            <Button variant="primary" large label={t('level.start')} onPress={onTest} />
          </ThemeProvider>
          <Button variant="ghost" label={t('level.notNow')} onPress={() => router.back()} />
        </View>
      </View>
    </ProfilePage>
  );
}

const styles = StyleSheet.create({
  content: { gap: space.s4 },
  body: { gap: space.s6, paddingHorizontal: screenGutter },
  heading: { gap: space.s2 },
  centered: { textAlign: 'center' },
  step: { flexDirection: 'row', gap: space.s4 },
  stepText: { flex: 1, gap: space.s1 },
  icon: { width: ICON, height: ICON },
  actions: { gap: space.s2 },
});
