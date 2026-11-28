import { router } from 'expo-router';
import { Canvas } from '@shopify/react-native-skia';
import { useCallback, useState } from 'react';
import type { LayoutChangeEvent } from 'react-native';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFocusLoad } from '@/features/data-loading/use-focus-load';
import { hasLanguageName } from '@/i18n/language-name';
import { useDatabase } from '@/features/startup/database-provider';
import { Button } from '@/ui/button';
import { GroupStar, groupStarColorsOf } from '@/ui/group-star';
import { KeyChip } from '@/ui/key-chip';
import { NightScreen } from '@/ui/night-screen';
import { ScreenHeader } from '@/ui/screen-header';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { cellOf, columnsFor, nudges } from './language-sky';
import type { SkyGroup } from './language-sky';
import { loadLanguageSky } from './load-language-sky';

/** The space a star has above its name, and the most lines a name takes before it is cut (the label says it whole). */
const STAR_BAND = 64;
const NAME_LINES = 2;
const CAPTION_LINE = 16;

/**
 * The language sky (design/DESIGN.md §9): a night screen titled with the language, one star per group with its name under
 * it. The star grows with the share of the group's words learned and never dims. Pressing a star opens its group. The keys
 * the learner holds sit in the header. Each star is a real button, so a screen reader walks the groups one by one.
 */
export function SkyScreen() {
  return (
    <NightScreen seed="sky">
      <SkyContent />
    </NightScreen>
  );
}

function SkyContent() {
  const { t, i18n } = useTranslation();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  // Read again each time the screen comes into focus, so a part just finished shows at once.
  const load = useCallback(() => loadLanguageSky(db), [db]);
  const loaded = useFocusLoad(load, 'The language sky');
  const sky = loaded.status === 'ready' ? loaded.data : null;

  const name = sky === null ? undefined : hasLanguageName(sky.language) ? t(`languages.${sky.language}`) : sky.language;
  // The language name is lower case in the interface's own text ("inglés"); a title starts with a capital.
  const title = name === undefined ? undefined : name.charAt(0).toLocaleUpperCase(i18n.language) + name.slice(1);
  const keys = sky?.keys ?? 0;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScreenHeader
        title={title ?? t('sky.title')}
        closeLabel={t('sky.back')}
        onClose={() => router.back()}
        accessory={
          keys > 0 ? (
            <KeyChip
              count={new Intl.NumberFormat(i18n.language).format(keys)}
              accessibilityLabel={t('sky.keysButton', { count: keys })}
              onPress={() => router.push('/keys')}
            />
          ) : undefined
        }
      />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.s6 }]}>
        {loaded.status === 'loading' && (
          <ThemedText variant="body" color="textMuted">
            {t('sky.loading')}
          </ThemedText>
        )}
        {loaded.status === 'failed' && <ThemedText variant="body">{t('sky.failed')}</ThemedText>}
        {loaded.status === 'ready' && sky === null && <ThemedText variant="body">{t('sky.empty')}</ThemedText>}
        {sky !== null && sky.freePicks > 0 && <FreePicksOffer count={sky.freePicks} />}
        {sky !== null && <GroupStars groups={sky.groups} />}
      </ScrollView>
    </View>
  );
}

/**
 * For a learner who never chose where to start (they finished onboarding before the chooser): the free picks they still
 * have, and the way to the list that spends them.
 */
function FreePicksOffer({ count }: { count: number }) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  return (
    <View style={[styles.offer, { backgroundColor: colors.surface, borderRadius: radius.lg }]}>
      <ThemedText variant="body">{t('sky.freePicks', { count })}</ThemedText>
      <Button variant="secondary" label={t('sky.choose')} onPress={() => router.push('/keys')} />
    </View>
  );
}

function GroupStars({ groups }: { groups: SkyGroup[] }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const columns = columnsFor(fontScale);
  const cellWidth = width / columns;
  // Names take their room at large text sizes, so no row overlaps the next.
  const rowHeight = STAR_BAND + NAME_LINES * CAPTION_LINE * Math.max(1, fontScale) + space.s2;
  const rows = Math.ceil(groups.length / columns);
  const nudge = nudges(groups.length);
  const starColors = groupStarColorsOf(colors);
  const at = (index: number) => {
    const { column, row } = cellOf(index, columns);
    const shift = nudge[index] ?? { x: 0, y: 0 };
    return {
      x: (column + 0.5 + shift.x) * cellWidth,
      y: row * rowHeight + STAR_BAND / 2 + shift.y * STAR_BAND,
    };
  };

  return (
    <View onLayout={onLayout} style={{ height: rows * rowHeight }}>
      <Canvas style={styles.canvas} pointerEvents="none">
        {groups.map((group, index) => (
          <GroupStar key={group.id} {...at(index)} stage={group.stage} colors={starColors} />
        ))}
      </Canvas>
      {groups.map((group, index) => {
        const { column, row } = cellOf(index, columns);
        return (
          <Pressable
            key={group.id}
            accessibilityRole="button"
            accessibilityLabel={`${group.title}. ${t(`sky.stage.${group.stage}`)}`}
            onPress={() => router.push({ pathname: '/group', params: { id: group.id } })}
            style={{
              position: 'absolute',
              left: column * cellWidth,
              top: row * rowHeight,
              width: cellWidth,
              height: rowHeight,
            }}
          >
            <View style={[styles.name, { top: STAR_BAND }]} importantForAccessibility="no-hide-descendants">
              <ThemedText
                variant="caption"
                color={group.stage === 'closed' ? 'textMuted' : 'text'}
                numberOfLines={NAME_LINES}
                style={styles.centered}
              >
                {group.title}
              </ThemedText>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    gap: space.s4,
    paddingHorizontal: screenGutter,
    paddingTop: space.s4,
  },
  offer: { gap: space.s3, padding: space.s4 },
  canvas: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  name: { position: 'absolute', left: space.s1, right: space.s1 },
  centered: { textAlign: 'center' },
});
