import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { Loaded } from '@/features/data-loading/use-focus-load';
import { PressDown } from '@/ui/press-down';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { ProfileSummary } from './use-profile-summary';

/** At least this wide, in dp, so at the largest text size the three tiles wrap onto two rows instead of squeezing. */
const TILE_BASIS = 96;
/** How far the tiles reach up over the night band. */
const OVERLAP = space.s5;

/**
 * Three numbers over the lower edge of Perfil's band (design/DESIGN.md §14 Profile): the streak, the words known and the
 * keys held. Each opens where it is explained. While they load, each shows a dash.
 */
export function StatTiles({ summary }: { summary: Loaded<ProfileSummary> }) {
  const { t, i18n } = useTranslation();
  const { colors, elevation, radius, size } = useTheme();
  const data = summary.status === 'ready' ? summary.data : null;
  const number = new Intl.NumberFormat(i18n.language);

  const tiles = [
    { count: data?.streakDays ?? null, label: (count: number) => t('profile.streakTile', { count }), href: '/stats' },
    { count: data?.knownWords ?? null, label: (count: number) => t('profile.wordsTile', { count }), href: '/words' },
    { count: data?.keys ?? null, label: (count: number) => t('profile.keysTile', { count }), href: '/keys' },
  ] as const;

  return (
    <View style={styles.row}>
      {tiles.map(({ count, label, href }) => {
        const words = label(count ?? 0);
        return (
          <PressDown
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
            <ThemedText variant="title" style={styles.number}>
              {count === null ? t('stats.noData') : number.format(count)}
            </ThemedText>
            <ThemedText variant="caption" color="textMuted" style={styles.label}>
              {words}
            </ThemedText>
          </PressDown>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s2, marginTop: -OVERLAP, paddingHorizontal: screenGutter },
  tile: { flexGrow: 1, flexBasis: TILE_BASIS },
  surface: { alignItems: 'center', paddingVertical: space.s3, paddingHorizontal: space.s2 },
  number: { fontVariant: ['tabular-nums'] },
  label: { textAlign: 'center' },
});
