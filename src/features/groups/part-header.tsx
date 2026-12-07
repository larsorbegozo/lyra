import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { STRIP_ASPECT } from '@/core/constellation';
import { GroupIcon } from '@/ui/group-icon';
import { IconButton } from '@/ui/icon-button';
import { PressDown } from '@/ui/press-down';
import { StripConstellation } from '@/ui/strip-constellation';
import { categoryKeyOf, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { KeyProgress } from './key-progress';
import type { Group, GroupPart } from './load-group';

/** What a group looks like before it has been read: what its tile in Palabras already knows. */
export type GroupFace = Pick<Group, 'title' | 'color' | 'icon' | 'started'>;

/**
 * The top of a group's screen (design/DESIGN.md §9, "Inside a group, redesigned"): back and the group's icon, its name,
 * the preview of the part in view on a piece of night sky, and how near that part is to its key. It looks like the
 * group's tile in Palabras.
 */
export function PartHeader({ group, groupId, index }: { group: Group; groupId: string; index: number }) {
  const part = group.parts[index];
  if (part === undefined) return null;
  return (
    <GroupCard face={group}>
      <Preview group={group} groupId={groupId} index={index} part={part} />
      {part.open && <PartKey part={part} />}
    </GroupCard>
  );
}

/** The same top with its sky still empty, which a group's screen slides in with. */
export function EmptyPartHeader({ face }: { face: GroupFace }) {
  return (
    <GroupCard face={face}>
      <EmptySky />
    </GroupCard>
  );
}

function EmptySky() {
  const { colors, radius } = useTheme();
  return (
    <View style={[styles.sky, { backgroundColor: colors.sky, borderRadius: radius.lg }]}>
      <View style={styles.strip} />
    </View>
  );
}

function GroupCard({ face, children }: { face: GroupFace; children: ReactNode }) {
  const { colors, category, radius, scheme } = useTheme();
  const look = category[categoryKeyOf(face.color)];
  return (
    <View
      style={[
        styles.card,
        { borderRadius: radius.tile },
        face.started
          ? { backgroundColor: look.tile, borderColor: look.tile }
          : { backgroundColor: colors.surfaceSunken, borderColor: colors.border, borderStyle: 'dashed' },
      ]}
    >
      {/* The tile tones are light in both modes, so what sits on one takes the light palette's ink. */}
      <ThemeProvider scheme={face.started ? 'light' : scheme}>
        <CardTop face={face} outline={look.fill} />
        {children}
      </ThemeProvider>
    </View>
  );
}

function CardTop({ face, outline }: { face: GroupFace; outline: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <>
      <View style={styles.top}>
        <IconButton icon="chevronLeft" accessibilityLabel={t('group.back')} onPress={() => router.back()} />
        <GroupIcon name={face.icon} color={face.started ? colors.onTile : outline} outline={!face.started} />
      </View>
      <ThemedText variant="title" accessibilityRole="header">
        {face.title}
      </ThemedText>
    </>
  );
}

interface PreviewProps {
  group: Group;
  groupId: string;
  index: number;
  part: GroupPart;
}

/** An open part's preview opens the full screen as a whole: its stars are too close to be pressed one by one. */
function Preview({ group, groupId, index, part }: PreviewProps) {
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
        <StripConstellation
          faint={!part.open}
          stars={part.stars}
          lines={part.lines}
          accessibilityLabel={label}
        />
      </ThemeProvider>
    </View>
  );

  if (!part.open) return sky;
  return (
    <PressDown
      accessibilityRole="button"
      accessibilityLabel={t('group.expand')}
      accessibilityHint={label}
      onPress={() => router.push({ pathname: '/group-sky', params: { id: groupId, part: part.id } })}
      surfaceStyle={() => null}
    >
      {sky}
    </PressDown>
  );
}

/** How near an open part is to its key, or that it is finished. */
function PartKey({ part }: { part: GroupPart }) {
  const { t } = useTranslation();
  if (part.toKey !== null) return <KeyProgress progress={part.toKey} />;
  return part.finished ? <ThemedText variant="label">{t('group.finished')}</ThemedText> : null;
}

const styles = StyleSheet.create({
  card: { gap: space.s2, padding: space.s3, borderWidth: 1.5 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sky: { overflow: 'hidden', paddingHorizontal: space.s2 },
  strip: { aspectRatio: STRIP_ASPECT },
});
