import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { Constellation } from '@/ui/constellation';
import { GroupIcon } from '@/ui/group-icon';
import { IconButton } from '@/ui/icon-button';
import { ProgressBar } from '@/ui/progress-bar';
import { categoryKeyOf, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import type { Group, GroupPart } from './load-group';

/** Width over height of the preview: a strip, since its stars run from left to right. */
const PREVIEW_ASPECT = 3;
const PREVIEW_STAR_SCALE = 0.75;

/**
 * The top of a group's screen (design/DESIGN.md §9, "Inside a group, redesigned"): back and the group's icon, its name,
 * the preview of the part in view on a piece of night sky, and how near that part is to its key. It looks like the
 * group's tile in Palabras.
 */
export function PartHeader({ group, groupId, index }: { group: Group; groupId: string; index: number }) {
  const { colors, category, radius, scheme } = useTheme();
  const look = category[categoryKeyOf(group.color)];
  const part = group.parts[index];
  if (part === undefined) return null;

  return (
    <View
      style={[
        styles.card,
        { borderRadius: radius.tile },
        group.started
          ? { backgroundColor: look.tile, borderColor: look.tile }
          : { backgroundColor: colors.surfaceSunken, borderColor: colors.border, borderStyle: 'dashed' },
      ]}
    >
      {/* The tile tones are light in both modes, so what sits on one takes the light palette's ink. */}
      <ThemeProvider scheme={group.started ? 'light' : scheme}>
        <HeaderContent group={group} groupId={groupId} index={index} part={part} outline={look.fill} />
      </ThemeProvider>
    </View>
  );
}

interface HeaderContentProps {
  group: Group;
  groupId: string;
  index: number;
  part: GroupPart;
  outline: string;
}

function HeaderContent({ group, groupId, index, part, outline }: HeaderContentProps) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  return (
    <>
      <View style={styles.top}>
        <IconButton icon="chevronLeft" accessibilityLabel={t('group.back')} onPress={() => router.back()} />
        <GroupIcon name={group.icon} color={group.started ? colors.onTile : outline} outline={!group.started} />
      </View>
      <ThemedText variant="title" accessibilityRole="header">
        {group.title}
      </ThemedText>
      <Preview group={group} groupId={groupId} index={index} part={part} />
      {part.open && <KeyProgress part={part} />}
    </>
  );
}

/** An open part's preview opens the full screen as a whole: its stars are too close to be pressed one by one. */
function Preview({ group, groupId, index, part }: Omit<HeaderContentProps, 'outline'>) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const values = { title: group.title, current: index + 1 };
  const label = part.open
    ? t('group.label', { ...values, count: part.lit, total: part.stars.length })
    : t('group.closedLabel', values);
  const sky = (
    <View style={[styles.sky, { backgroundColor: colors.sky, borderRadius: radius.lg }]}>
      {/* The sky is night in both modes. */}
      <ThemeProvider scheme="dark">
        <Constellation
          faint={!part.open}
          stars={part.stars}
          lines={part.lines}
          aspectRatio={PREVIEW_ASPECT}
          starScale={PREVIEW_STAR_SCALE}
          accessibilityLabel={label}
        />
      </ThemeProvider>
    </View>
  );

  if (!part.open) return sky;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('group.expand')}
      accessibilityHint={label}
      onPress={() => router.push({ pathname: '/group-sky', params: { id: groupId, part: part.id } })}
    >
      {sky}
    </Pressable>
  );
}

/** How near an open part is to its key, or that it is finished. */
function KeyProgress({ part }: { part: GroupPart }) {
  const { t } = useTranslation();
  if (part.toKey === null) {
    return part.finished ? <ThemedText variant="label">{t('group.finished')}</ThemedText> : null;
  }
  const { done, needed: total } = part.toKey;
  return (
    <View style={styles.key}>
      <ThemedText variant="label">{t('group.remaining', { count: total - done })}</ThemedText>
      <View style={styles.bar}>
        <ProgressBar progress={done / total} tone="primary" accessibilityLabel={t('group.keyProgress', { done, total })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s2, padding: space.s3, borderWidth: 1.5 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sky: { overflow: 'hidden', paddingHorizontal: space.s2 },
  key: { gap: space.s1 },
  bar: { flexDirection: 'row' },
});
