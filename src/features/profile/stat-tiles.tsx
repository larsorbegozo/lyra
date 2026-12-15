import { router } from 'expo-router';
import { Image, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Loaded } from '@/features/data-loading/use-focus-load';
import { homeArt } from '@/ui/home-art';
import { PressDown } from '@/ui/press-down';
import { StreakFlame } from '@/ui/streak-flame';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { ProfileSummary } from './use-profile-summary';

/** At least this wide, in dp, so at the largest text size the tiles wrap onto two rows instead of squeezing. */
const TILE_BASIS = 140;
const FLAME_DP = 32;

/**
 * Two numbers under Perfil's header (design/DESIGN.md §14 Profile): the streak and the words known. Each opens where it is explained. While they load, each shows a dash.
 */
export function StatTiles({ summary }: { summary: Loaded<ProfileSummary> }) {
  const { t, i18n } = useTranslation();
  const { colors, elevation, radius, size } = useTheme();
  const data = summary.status === 'ready' ? summary.data : null;
  const number = new Intl.NumberFormat(i18n.language);

  const tiles = [
    { count: data?.streakDays ?? null, label: (count: number) => t('profile.streakTile', { count }), href: '/stats', picture: <StreakFlame days={data?.streakDays ?? 0} size={FLAME_DP} /> },
    { count: data?.knownWords ?? null, label: (count: number) => t('profile.wordsTile', { count }), href: '/words', picture: <Image source={homeArt.book.source} style={homeArt.book} /> },
  ] as const;

  return (
    <View style={styles.row}>
      {tiles.map(({ count, label, href, picture }) => {
        const words = label(count ?? 0);
        return (
          <PressDown
            large
            key={href}
            onPress={() => router.push(href)}
            accessibilityRole="button"
            accessibilityLabel={count === null ? words : `${number.format(count)} ${words}`}
            style={styles.tile}
            surfaceStyle={() => [
              elevation[1],
              styles.surface,
              { backgroundColor: colors.surface, borderRadius: radius.lg, minHeight: size.touchMin },
            ]}
          >
            {picture}
            <View style={styles.text}>
              <ThemedText variant="display" style={styles.number}>
                {count === null ? t('stats.noData') : number.format(count)}
              </ThemedText>
              <ThemedText variant="label" color="textMuted">
                {words}
              </ThemedText>
            </View>
          </PressDown>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2, paddingHorizontal: screenGutter },
  tile: { flexGrow: 1, flexBasis: TILE_BASIS },
  surface: { flexDirection: 'row', alignItems: 'center', gap: space.s3, paddingVertical: space.s3, paddingHorizontal: space.s4 },
  text: { flexShrink: 1 },
  number: { fontVariant: ['tabular-nums'] },
});
