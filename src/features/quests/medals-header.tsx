import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Trans } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHeroHeight } from '@/ui/night-hero';
import { nightScene, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { sky, skyMotion, trophy, trophyMotion } from './medal-art';
import { MedalImage } from './medal-image';
import { useMedalMotion } from './use-medal-motion';

/** The sky's art is 856x378 and the trophy's 480x258; the trophy takes this share of the screen's width. */
const TROPHY_WIDTH = 0.38;

/** Logros' header, where Lyra's hero is on the other tabs: the sky, the trophy and how many levels are earned. */
export function MedalsHeader({ count }: { count: { earned: number; total: number } | null }) {
  const insets = useSafeAreaInsets();
  const height = useHeroHeight();
  const { width } = useWindowDimensions();
  const animate = useMedalMotion(true);
  return (
    <View style={[styles.header, { minHeight: height, paddingTop: insets.top }]}>
      <MedalImage still={sky} motion={skyMotion} animate={animate} style={[styles.sky, { height: (width * 378) / 856 }]} />
      <MedalImage still={trophy} motion={trophyMotion} animate={animate} style={{ width: width * TROPHY_WIDTH, aspectRatio: 480 / 258 }} />
      {count !== null && (
        <ThemedText variant="bodyStrong" style={styles.count}>
          <Trans
            i18nKey="quests.medal.unlocked"
            count={count.earned}
            values={{ total: count.total }}
            components={{ gold: <ThemedText variant="bodyStrong" color="star" /> }}
          />
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { justifyContent: 'flex-end', alignItems: 'center', backgroundColor: nightScene.heroSky, paddingBottom: space.s2, gap: space.s1 },
  sky: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  count: { textAlign: 'center', color: nightScene.tabLabel },
});
