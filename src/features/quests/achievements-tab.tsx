import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { Trans, useTranslation } from 'react-i18next';

import type { Achievement } from '@/core/quests';
import { gameRaised, space, stackedFontScale, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { MEDAL_ART, SHINES, shineLocked, trophy, trophyMotion } from './medal-art';
import { MedalImage } from './medal-image';
import { medals, TIERS } from './medals';
import type { Medal } from './medals';

const COLUMNS = 3;

/** Logros, Misiones' third tab (design/DESIGN.md §14): one medal per family. */
export function AchievementsTab({ achievements, animate }: { achievements: readonly Achievement[]; animate: boolean }) {
  const { t } = useTranslation();
  const { radius, size } = useTheme();
  const columns = useWindowDimensions().fontScale >= stackedFontScale ? 2 : COLUMNS;
  const earned = achievements.filter(({ completedOn }) => completedOn !== null).length;
  return (
    <View style={[styles.box, { borderRadius: radius.xl, borderWidth: size.questBorder, borderColor: gameRaised.panel.edge }]}>
      <MedalImage still={trophy} motion={trophyMotion} animate={animate} style={styles.trophy} />
      <ThemedText variant="bodyStrong" style={styles.text}>
        <Trans
          i18nKey="quests.medal.unlocked"
          count={earned}
          values={{ total: achievements.length }}
          components={{ gold: <ThemedText variant="bodyStrong" color="star" /> }}
        />
      </ThemedText>
      <ThemedText variant="title" accessibilityRole="header" style={styles.text}>
        {t('quests.medal.collection')}
      </ThemedText>
      <View style={styles.grid}>
        {medals(achievements).map((medal, index) => (
          <MedalCell key={medal.family} medal={medal} column={index % columns} columns={columns} animate={animate} />
        ))}
      </View>
    </View>
  );
}

function MedalCell({ medal, column, columns, animate }: { medal: Medal; column: number; columns: number; animate: boolean }) {
  const { t } = useTranslation();
  const { family, tier, next, progress, target } = medal;
  const art = MEDAL_ART[family];
  const name = t(`quests.medal.family.${family}`);
  const level = tier === null ? t('quests.medal.none') : t(`quests.medal.tier.${tier}`);
  const label =
    next === null
      ? t('quests.medal.readDone', { family: name, level })
      : t('quests.medal.read', { family: name, level, progress, target, next: t(`quests.medal.tier.${next}`) });
  return (
    <View accessible accessibilityLabel={label} style={[styles.cell, { width: `${100 / columns}%` }]}>
      <MedalImage
        still={tier === null ? art.locked : art.levels[TIERS.indexOf(tier)]}
        motion={tier === null ? shineLocked : SHINES[column]}
        animate={animate}
        style={styles.medal}
      />
      <ThemedText variant="bodyStrong" style={styles.text}>
        {name}
      </ThemedText>
      <ThemedText variant="caption" color="textMuted" style={[styles.text, styles.count]}>
        {t('quests.count', { progress, target })}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: space.s2, paddingVertical: space.s3 },
  // The art is 480x258.
  trophy: { width: '45%', aspectRatio: 480 / 258, alignSelf: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: space.s4 },
  cell: { alignItems: 'center', paddingHorizontal: space.s1 },
  medal: { width: '90%', aspectRatio: 1 },
  text: { textAlign: 'center' },
  count: { fontVariant: ['tabular-nums'] },
});
