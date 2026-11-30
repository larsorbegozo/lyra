import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { addDays, localDateOf, startOfLocalDate } from '@/core/time/local-date';
import type { Loaded } from '@/features/data-loading/use-focus-load';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { faint, space, tabularNumbers, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { PulseRings } from './pulse-rings';
import { countsLine, sessionCounts } from './session-counts';
import type { SessionCount } from './session-counts';
import type { NextSession } from './use-next-session';

interface AprenderCardProps {
  next: Loaded<NextSession>;
  goalReached: boolean;
}

/** The card's least height (design/DESIGN.md §14). */
const MIN_HEIGHT = space.s10 + space.s8 - space.s1;

const open = () => router.push('/session');

/**
 * Home's way into Aprender (design/DESIGN.md §14): one card, all of it the button, whose emphasis follows the day. Lit
 * while something is due, calm once the daily goal is reached (and while counting), out when nothing is due.
 */
export function AprenderCard({ next, goalReached }: AprenderCardProps) {
  const { t, i18n } = useTranslation();
  const { colors, radius } = useTheme();

  if (next.status !== 'ready') {
    const line = t(next.status === 'loading' ? 'home.counting' : 'home.countFailed');
    return (
      <Card tone="calm" label={t('home.startLabel', { summary: line })} pill={t('home.start')}>
        <ThemedText variant="label">{t('home.learnTitle')}</ThemedText>
        <ThemedText variant="body" color="textMuted">
          {line}
        </ThemedText>
      </Card>
    );
  }

  const counts = sessionCounts(next.data);
  const [first, ...rest] = counts;

  if (first === undefined) {
    return (
      <View
        style={[
          styles.card,
          { borderRadius: radius.xl, backgroundColor: colors.surfaceSunken, borderColor: colors.border },
        ]}
      >
        <View style={styles.info}>
          <ThemedText variant="label" color="textMuted">
            {t('home.learnTitle')}
          </ThemedText>
          <ThemedText variant="heading" color="textMuted">
            {t('home.nothingDue')}
          </ThemedText>
          {next.data.returning !== null && (
            <ThemedText variant="body" color="textMuted">
              {returningLine(next.data.returning, i18n.language, t)}
            </ThemedText>
          )}
        </View>
      </View>
    );
  }

  if (goalReached) {
    const left = t('home.left', { count: first.count, what: countsLine([first], t) });
    return (
      <Card tone="calm" label={t('home.againLabel', { summary: left })} pill={t('home.again')}>
        <View style={styles.reached}>
          <Icon name="check" color={colors.star} />
          <ThemedText variant="label" color="starText" style={styles.shrink}>
            {t('home.goalReached')}
          </ThemedText>
        </View>
        <ThemedText variant="heading">{left}</ThemedText>
        <ThemedText variant="body" color="textMuted">
          {t('home.ifYouLike')}
        </ThemedText>
      </Card>
    );
  }

  return (
    <Card tone="lit" label={t('home.startLabel', { summary: countsLine(counts, t) })} pill={t('home.start')}>
      <ThemedText variant="label" color="onPrimary">
        {t('home.learnTitle')}
      </ThemedText>
      <BigCount {...first} />
      {rest.length > 0 && (
        <ThemedText variant="label" color="onPrimary">
          {t('home.andRest', { rest: countsLine(rest, t) })}
        </ThemedText>
      )}
    </Card>
  );
}

/** "Mañana vuelven 9 repasos", or the day itself when it is further off. */
function returningLine({ date, count }: NonNullable<NextSession['returning']>, language: string, t: TFunction): string {
  const tomorrow = addDays(localDateOf(new Date()), 1);
  if (date === tomorrow) return t('home.returnsTomorrow', { count });
  const day = new Intl.DateTimeFormat(language, { weekday: 'long', day: 'numeric', month: 'long' });
  return t('home.returnsOn', { count, date: day.format(startOfLocalDate(date)) });
}

/**
 * The count with its number large, wherever the translation puts it: the string is split around the number, so a
 * language that names the noun first still reads in order.
 */
function BigCount({ kind, count }: SessionCount) {
  const { t } = useTranslation();
  const phrase = t(kind, { count });
  const number = String(count);
  const at = phrase.indexOf(number);
  const before = at < 0 ? phrase : phrase.slice(0, at).trim();
  const after = at < 0 ? '' : phrase.slice(at + number.length).trim();
  const word = (text: string) =>
    text !== '' && (
      <ThemedText variant="bodyStrong" color="onPrimary" style={styles.shrink}>
        {text}
      </ThemedText>
    );
  return (
    <View style={styles.count}>
      {word(before)}
      {at >= 0 && (
        <ThemedText variant="heroNumber" color="onPrimary" style={tabularNumbers}>
          {number}
        </ThemedText>
      )}
      {word(after)}
    </View>
  );
}

interface CardProps {
  tone: 'lit' | 'calm';
  /** The whole card in words, for a screen reader. */
  label: string;
  /** What the pill says. It is a mark: the card is the button. */
  pill: string;
  children: React.ReactNode;
}

function Card({ tone, label, pill, children }: CardProps) {
  const { colors, radius, size } = useTheme();
  const lit = tone === 'lit';
  const pillText = lit ? 'primaryPressed' : 'text';
  return (
    <PressDown
      onPress={open}
      accessibilityRole="button"
      accessibilityLabel={label}
      surfaceStyle={(pressed) => [
        styles.card,
        {
          borderRadius: radius.xl,
          backgroundColor: lit ? (pressed ? colors.primaryPressed : colors.primary) : colors.surface,
          borderColor: lit ? faint(colors.onPrimary) : colors.border,
          boxShadow: lit ? [{ offsetX: 0, offsetY: space.s2, blurRadius: space.s7, color: colors.primary }] : undefined,
        },
      ]}
    >
      {lit && <PulseRings radius={radius.xl} color={colors.primaryText} />}
      <View style={styles.info}>{children}</View>
      <View
        style={[
          styles.pill,
          {
            minHeight: size.touchMin,
            borderRadius: radius.pill,
            backgroundColor: lit ? colors.onPrimary : colors.primarySoft,
          },
        ]}
      >
        <ThemedText variant="label" color={pillText} style={styles.shrink}>
          {pill}
        </ThemedText>
        <Icon name="arrowRight" color={colors[pillText]} size={size.iconSm} />
      </View>
    </PressDown>
  );
}

const styles = StyleSheet.create({
  // The pill goes under the words, full width, when the two no longer fit side by side.
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space.s3,
    minHeight: MIN_HEIGHT,
    paddingVertical: space.s4,
    paddingRight: space.s4,
    paddingLeft: space.s5,
    borderWidth: 1,
  },
  info: { flexGrow: 999, flexShrink: 1 },
  pill: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s2,
    paddingHorizontal: space.s4,
    paddingVertical: space.s2,
  },
  count: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: space.s2 },
  reached: { flexDirection: 'row', alignItems: 'center', gap: space.s1 },
  shrink: { flexShrink: 1 },
});
