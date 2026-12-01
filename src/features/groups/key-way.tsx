import type { TFunction } from 'i18next';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { GroupIcon } from '@/ui/group-icon';
import { PressDown } from '@/ui/press-down';
import { categoryKeyOf, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { KeyBar } from './key-bar';
import type { NextKey } from './key-list';
import { KeyTile, KeyTileGrid } from './key-tile';

const openGroup = (part: NextKey) =>
  router.push({ pathname: '/group', params: { id: part.groupId, part: part.partId } });

/** What a part on its way to a key says to a screen reader: where it is and how far. */
function wayLabel(part: NextKey, t: TFunction): string {
  return [
    t('keys.wayOpen', { group: part.groupTitle, part: part.number }),
    t('group.remaining', { count: part.needed - part.done }),
    part.waiting > 0 && t('group.waiting', { count: part.waiting }),
  ]
    .filter(Boolean)
    .join('. ');
}

/**
 * The parts on their way to a key (design/DESIGN.md §9, "The keys screen"): with nothing to open, the closest one large
 * and the rest as tiles; with something to open, all of them as tiles under it. Each opens its group.
 */
export function KeyWay({ parts, featured }: { parts: readonly NextKey[]; featured: boolean }) {
  const { t } = useTranslation();
  const [first, ...rest] = parts;
  const tiles = featured ? rest : parts;
  return (
    <>
      {featured && first !== undefined && (
        <View style={styles.section}>
          <ThemedText variant="label" color="textMuted" accessibilityRole="header">
            {t('keys.nearest')}
          </ThemedText>
          <NearestPart part={first} />
        </View>
      )}
      {tiles.length > 0 && (
        <View style={styles.section}>
          <ThemedText variant="label" color="textMuted" accessibilityRole="header">
            {t(featured ? 'keys.others' : 'keys.alsoOnTheWay')}
          </ThemedText>
          <KeyTileGrid
            tiles={tiles.map((part) => ({
              key: part.partId,
              tile: (
                <KeyTile
                  title={part.groupTitle}
                  line={t('keys.tilePart', { part: part.number })}
                  count={t('keys.tileCount', { done: part.done, needed: part.needed })}
                  note={part.waiting > 0 ? t('keys.tileWaiting', { count: part.waiting }) : t('keys.tileMissing', { count: part.needed - part.done })}
                  color={part.color}
                  icon={part.icon}
                  progress={part}
                  accessibilityLabel={wayLabel(part, t)}
                  onPress={() => openGroup(part)}
                />
              ),
            }))}
          />
        </View>
      )}
    </>
  );
}

/** The closest part to a key, large: its three stretches counted, and what to do to get the key. */
function NearestPart({ part }: { part: NextKey }) {
  const { t } = useTranslation();
  const { category, radius } = useTheme();
  const look = category[categoryKeyOf(part.color)];
  const rest = Math.max(0, part.needed - part.done - part.waiting);
  return (
    <PressDown
      onPress={() => openGroup(part)}
      accessibilityRole="button"
      accessibilityLabel={wayLabel(part, t)}
      surfaceStyle={() => [styles.nearest, { borderRadius: radius.tile, backgroundColor: look.tile, borderColor: look.tile }]}
    >
      <ThemeProvider scheme="light">
        <NearestContent part={part} rest={rest} />
      </ThemeProvider>
    </PressDown>
  );
}

function NearestContent({ part, rest }: { part: NextKey; rest: number }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const missing = part.needed - part.done;
  return (
    <>
      <View style={styles.head}>
        <View style={styles.title}>
          <ThemedText variant="title" color="onTile">
            {part.groupTitle}
          </ThemedText>
          <ThemedText variant="label" color="onTile">
            {t('keys.tilePart', { part: part.number })}
          </ThemedText>
        </View>
        <GroupIcon name={part.icon} color={colors.onTile} />
      </View>
      <ThemedText variant="bodyStrong" color="onTile">
        {t('keys.tileCount', { done: part.done, needed: part.needed })}
      </ThemedText>
      <KeyBar progress={part} />
      <View style={styles.legend}>
        <ThemedText variant="caption" color="onTile">
          {t('keys.legendDone', { count: part.done })}
        </ThemedText>
        {part.waiting > 0 && (
          <ThemedText variant="caption" color="onTile">
            {t('keys.legendWaiting', { count: part.waiting })}
          </ThemedText>
        )}
        <ThemedText variant="caption" color="onTile">
          {t('keys.legendRest', { count: rest })}
        </ThemedText>
      </View>
      {part.waiting > 0 && (
        <View style={[styles.tomorrow, { backgroundColor: colors.surface, borderRadius: radius.md }]}>
          <ThemedText variant="label">
            {part.waiting >= missing
              ? t('keys.tomorrowAll', { count: missing })
              : t('keys.tomorrowSome', { count: part.waiting })}
          </ThemedText>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.s3 },
  nearest: { gap: space.s3, padding: space.s4, borderWidth: 2 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s3 },
  title: { flexShrink: 1 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.s3 },
  tomorrow: { padding: space.s3 },
});
