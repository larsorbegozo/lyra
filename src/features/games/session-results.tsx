import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PartChip } from '@/features/constellation/part-chip';
import { partLabel } from '@/features/constellation/part-label';
import { Button } from '@/ui/button';
import { Icon } from '@/ui/icon';
import { ProgressBar } from '@/ui/progress-bar';
import { StripConstellation } from '@/ui/strip-constellation';
import { radius, screenGutter, space, tabularNumbers, ThemeProvider, useTheme } from '@/ui/theme';
import type { Palette } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { useReveal } from '@/ui/use-reveal';

import { returningLine } from '@/features/home/returning-reviews';
import type { Returning } from '@/features/home/returning-reviews';

import type { DayResult } from './day-result';
import type { SessionSummary } from './session-summary';

interface SessionResultsProps {
  /** "Sesión completa" or "Repaso completo". */
  title: string;
  /** One caption under the heading, or null for none: what the session's answers did not count for. */
  note: string | null;
  /** Null when the sky could not be read: the summary then shows no constellation or gains from it. */
  summary: SessionSummary | null;
  /** Null when the session was not recorded: the summary then says nothing about the goal. */
  day: DayResult | null;
  /** The next day reviews come back, or null when none is waiting on a later day. */
  returning: Returning | null;
  /** Something to offer under what was gained, such as the daily reminder, when no streak screen carried it. */
  offer?: ReactNode;
  /** Opens the spend-a-key list, offered when the session earned a key. Without it no key is offered. */
  onSpendKey?: () => void;
  /** The buttons, pinned under the summary. */
  actions: ReactNode;
}

/**
 * The summary of a session (design/DESIGN.md §14, Session results), on the theme's page: what was gained, whether the
 * day's goal was reached, the part's constellation with the stars this session lit, a key if it earned one, and the
 * buttons pinned under it. What is zero is left out.
 */
export function SessionResults({ title, note, summary, day, returning, offer, onSpendKey, actions }: SessionResultsProps) {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { reveal, skip } = useReveal(summary?.sky?.steps ?? []);
  const part = summary?.sky?.part;
  const gained = summary !== null && (summary.newWords > 0 || summary.movedUp > 0);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top + space.s6 }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View>
          {gained && (
            <ThemedText variant="label" color="textMuted">
              {title}
            </ThemedText>
          )}
          <ThemedText variant="display" accessibilityRole="header">
            {gained ? t('study.gainedToday') : title}
          </ThemedText>
          {note !== null && (
            <ThemedText variant="caption" color="textMuted" style={styles.note}>
              {note}
            </ThemedText>
          )}
        </View>
        {summary !== null && gained && (
          <View style={styles.tiles}>
            {summary.newWords > 0 && (
              <Tile count={summary.newWords} label={t('study.newWordsTile', { count: summary.newWords })} fill="primarySoft" ink="primaryText" />
            )}
            {summary.movedUp > 0 && (
              <Tile count={summary.movedUp} label={t('study.movedUpTile', { count: summary.movedUp })} fill="surfaceSunken" ink="familiarText" />
            )}
          </View>
        )}
        {day?.goalReached === true && (
          <Notice icon="check" title={t('study.goalReached')} />
        )}
        {part !== undefined && (
          // The tap only skips the animation, which a screen reader does not need: it reads the finished sky's label.
          <Pressable onPress={skip} accessible={false}>
            {/* The sky is night in both modes. */}
            <ThemeProvider scheme="dark">
              <SkyCard>
                <PartChip part={part} />
                <StripConstellation large stars={part.stars} lines={part.lines} reveal={reveal} accessibilityLabel={partLabel(t, part)} />
              </SkyCard>
            </ThemeProvider>
          </Pressable>
        )}
        {part?.toKey != null && <KeyProgress done={part.toKey.done} total={part.toKey.needed} />}
        {returning !== null && (
          <Notice icon="stopwatch" title={returningLine(returning, i18n.language, t)} tone="textMuted" />
        )}
        {summary !== null && summary.keysEarned > 0 && onSpendKey !== undefined && (
          <KeyEarned count={summary.keysEarned} first={summary.firstKey} onSpendKey={onSpendKey} />
        )}
        {offer}
      </ScrollView>
      <View style={[styles.actions, { paddingBottom: insets.bottom + space.s3 }]}>{actions}</View>
    </View>
  );
}

/** What the session gained, as a number and what it counts. */
function Tile({ count, label, fill, ink }: { count: number; label: string; fill: keyof Palette; ink: keyof Palette }) {
  const { colors } = useTheme();
  return (
    <View accessible accessibilityLabel={`${count} ${label}`} style={[styles.tile, { backgroundColor: colors[fill] }]}>
      <ThemedText variant="heroNumber" color={ink} style={tabularNumbers}>
        {count}
      </ThemedText>
      <ThemedText variant="label" color={ink}>
        {label}
      </ThemedText>
    </View>
  );
}

/** One line on a card: good news, such as the day's goal reached, or when reviews come back. */
function Notice({ icon, title, tone = 'starText' }: { icon: 'check' | 'stopwatch'; title: string; tone?: 'starText' | 'textMuted' }) {
  const { colors, size } = useTheme();
  return (
    <View style={[styles.notice, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Icon name={icon} color={tone === 'starText' ? colors.star : colors.textMuted} size={size.iconMd} />
      <ThemedText variant="bodyStrong" color={tone} style={styles.noticeText}>
        {title}
      </ThemedText>
    </View>
  );
}

/** How near the part just studied is to its key. */
function KeyProgress({ done, total }: { done: number; total: number }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  return (
    <View style={[styles.progress, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <ThemedText variant="bodyStrong">{t('group.remaining', { count: total - done })}</ThemedText>
      <View style={styles.bar}>
        <ProgressBar progress={done / total} tone="primary" accessibilityLabel={t('group.keyProgress', { done, total })} />
      </View>
    </View>
  );
}

/** The night sky the constellation sits on. */
function SkyCard({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={[styles.sky, { backgroundColor: colors.sky }]}>{children}</View>;
}

/** A key the session earned, and the way to spend it (design/DESIGN.md §9, "Spending a key"). */
function KeyEarned({ count, first, onSpendKey }: { count: number; first: boolean; onSpendKey: () => void }) {
  const { t } = useTranslation();
  const { colors, size } = useTheme();
  return (
    <View style={[styles.key, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.keyTitle}>
        <Icon name="key" color={colors.star} size={size.iconMd} />
        <ThemedText variant="bodyStrong" color="starText" style={styles.keyTitleText}>
          {t('study.keyEarned', { count })}
        </ThemedText>
      </View>
      <ThemedText variant="body" color="textMuted">
        {t(first ? 'study.keyFirstBody' : 'study.keyEarnedBody')}
      </ThemedText>
      <Button variant="secondary" label={t('study.useKey')} onPress={onSpendKey} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingBottom: space.s4 },
  note: { marginTop: space.s1 },
  tiles: { flexDirection: 'row', gap: space.s2 },
  tile: { flex: 1, gap: space.s1, padding: space.s4, borderRadius: radius.lg },
  notice: { flexDirection: 'row', alignItems: 'center', gap: space.s3, padding: space.s4, borderWidth: 1, borderRadius: radius.lg },
  noticeText: { flex: 1 },
  progress: { gap: space.s2, padding: space.s4, borderWidth: 1, borderRadius: radius.lg },
  bar: { flexDirection: 'row' },
  sky: { gap: space.s2, padding: space.s2, borderRadius: radius.lg },
  actions: { flexDirection: 'row', gap: space.s3, paddingHorizontal: screenGutter, paddingTop: space.s3 },
  key: { gap: space.s3, padding: space.s4, borderWidth: 1, borderRadius: radius.lg },
  keyTitle: { flexDirection: 'row', alignItems: 'center', gap: space.s2 },
  keyTitleText: { flex: 1 },
});
