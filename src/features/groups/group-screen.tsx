import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useDatabase } from '@/features/startup/database-provider';
import { AmbientScope } from '@/ui/ambient-scope';
import { Arrive, ArrivalWait, useSlidIn } from '@/ui/arrive';
import { Button } from '@/ui/button';
import { GroupIcon } from '@/ui/group-icon';
import { Icon } from '@/ui/icon';
import { PalabrasSky } from '@/ui/palabras-sky';
import { duration, palabrasSky, radius, screenGutter, size, space, ThemeProvider } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { useReloadableFocusLoad } from '../data-loading/use-focus-load';
import { loadGroup } from './load-group';
import type { Group } from './load-group';
import { PartTabs } from './part-tabs';
import { WordCard } from './word-card';

import backIcon from '../../../assets/words/group/back.png';
import completeIcon from '../../../assets/words/group/complete.png';
import reviewIcon from '../../../assets/words/group/review.png';

/** Sizes of the video's art, in dp (design/DESIGN.md §9): the icon's panel, the small marks and the Repaso arrows. */
const ICON_PANEL = { width: 63, height: 60 };
const MARK = 18;
const REVIEW_ICON = 29;
/** Room kept under the button for the valley, on a screen with no inset of its own. */
const VALLEY_ROOM = 76;

/**
 * Inside a group (design/DESIGN.md §9, "Inside a group"): a night screen with the group's name and icon, a tab per part
 * and, for an open one, its words with Repaso pinned under them. A closed part names nothing. It opens on the part being
 * studied.
 */
export function GroupScreen() {
  return (
    <ThemeProvider scheme="profile">
      <AmbientScope>
        <GroupBody />
      </AmbientScope>
    </ThemeProvider>
  );
}

function GroupBody() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  // `part` is a part to show first.
  const { id, part: shownFirst } = useLocalSearchParams<{ id: string; part?: string }>();
  const [chosen, setChosen] = useState<number | null>(null);

  const load = useCallback(() => loadGroup(db, id, new Date()), [db, id]);
  const [loaded] = useReloadableFocusLoad(load, 'The group');
  // The words are drawn once the screen has slid in: drawing them on the way made the slide stutter.
  const slidIn = useSlidIn();
  const group = slidIn && loaded.status === 'ready' ? loaded.data : null;

  const opened = group?.parts.findIndex((candidate) => candidate.id === shownFirst) ?? -1;
  const index = chosen ?? (opened >= 0 ? opened : (group?.studying ?? 0));
  const part = group?.parts[index];
  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <PalabrasSky />
      <View style={[styles.content, { paddingTop: Math.max(insets.top, space.s4), paddingBottom: Math.max(insets.bottom + space.s3, VALLEY_ROOM) }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('group.back')} onPress={() => router.back()} style={styles.back}>
          <Image source={backIcon} style={styles.small} />
          <ThemedText variant="label" style={{ color: palabrasSky.cream }}>
            {t('words.title')}
          </ThemedText>
        </Pressable>
        {group === null || part === undefined ? (
          <ThemedText variant="body" style={{ color: palabrasSky.cream }}>
            {!slidIn || loaded.status === 'loading'
              ? t('group.loading')
              : t(loaded.status === 'failed' ? 'group.failed' : 'group.missing')}
          </ThemedText>
        ) : (
          <ArrivalWait value={0}>
            <Arrive index={0}>
              <Title group={group} index={index} />
            </Arrive>
            {group.parts.length > 1 && (
              <Arrive index={1}>
                <PartTabs group={group} index={index} onChange={setChosen} />
              </Arrive>
            )}
            {/* It takes the room between the tabs and the button, so the words scroll inside it. */}
            <Arrive index={2} style={styles.fill}>
              <View style={styles.fill}>
                {part.open ? (
                  // Keyed by place: another part then updates the cards instead of mounting new ones. It starts at the top.
                  <>
                    <ScrollView key={index} contentContainerStyle={styles.words}>
                      {part.entries.map((entry, place) => (
                        <WordCard key={place} entry={entry} />
                      ))}
                    </ScrollView>
                    {/* The cards melt into the sky at both ends instead of being cut. */}
                    <View style={[styles.fade, styles.fadeTop]} />
                    <View style={[styles.fade, styles.fadeBottom]} />
                  </>
                ) : (
                  <View style={styles.closed}>
                    <Icon name="lock" color={palabrasSky.muted} size={size.iconLg} />
                    <ThemedText variant="body" style={[styles.centered, { color: palabrasSky.muted }]}>
                      {t('group.wordsHidden')}
                    </ThemedText>
                  </View>
                )}
              </View>
            </Arrive>
            <Action group={group} groupId={id} index={index} />
          </ArrivalWait>
        )}
      </View>
    </View>
  );
}

/** The group's icon on a pixel panel, its name and, once the part in view is done, a check that settles into place. */
function Title({ group, index }: { group: Group; index: number }) {
  const { t } = useTranslation();
  const part = group.parts[index];
  const done = part?.open === true && part.finished;
  const reduceMotion = useReducedMotion();
  const settle = useSharedValue(1);
  useEffect(() => {
    if (!done || reduceMotion) return;
    settle.value = 0.8;
    settle.value = withSpring(1, { damping: 8 });
  }, [index, done, reduceMotion, settle]);
  const check = useAnimatedStyle(() => ({ transform: [{ scale: settle.value }] }));
  return (
    <View style={styles.title}>
      <View style={styles.icon}>
        <GroupIcon name={group.icon} color={palabrasSky.cream} size={size.iconLg} />
      </View>
      <View style={styles.fill}>
        <ThemedText variant="heading" accessibilityRole="header" style={{ color: palabrasSky.cream }}>
          {group.title}
        </ThemedText>
        {done && (
          <View style={styles.finished}>
            <Animated.Image source={completeIcon} style={[styles.small, check]} />
            <ThemedText variant="label" style={{ color: palabrasSky.cream }}>
              {t('group.finished')}
            </ThemedText>
          </View>
        )}
      </View>
    </View>
  );
}

/**
 * What the part in view offers, pinned at the bottom: Repaso of the group for an open part once a word is taught; for a
 * closed one, whether the path reaches it next, with the way to the path.
 */
function Action({ group, groupId, index }: { group: Group; groupId: string; index: number }) {
  const { t } = useTranslation();
  const part = group.parts[index];
  if (part?.open) {
    // The whole group's taught words, not only this part's (design/DESIGN.md §9, "Repasar este grupo").
    if (!group.parts.some((candidate) => candidate.lit > 0)) return null;
    return <ReviewButton onPress={() => router.push({ pathname: '/repaso', params: { group: groupId } })} />;
  }
  return (
    <View style={styles.footer}>
      <ThemedText variant="body" style={[styles.centered, { color: palabrasSky.muted }]}>
        {t(part?.next ? 'group.nextOnPath' : 'group.closed')}
      </ThemedText>
      {part?.next && <Button variant="primary" label={t('group.viewPath')} onPress={() => router.navigate('/')} />}
    </View>
  );
}

/** Lilac, with its arrows turning half a turn when pressed. */
function ReviewButton({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const reduceMotion = useReducedMotion();
  const turn = useSharedValue(0);
  const arrows = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        if (!reduceMotion) {
          turn.value = 0;
          turn.value = withTiming(1, { duration: duration.slow, easing: Easing.out(Easing.cubic) });
        }
        onPress();
      }}
      style={({ pressed }) => [styles.review, { backgroundColor: pressed ? palabrasSky.lilacPressed : palabrasSky.lilac }]}
    >
      <Animated.Image source={reviewIcon} style={[styles.reviewIcon, arrows]} />
      <ThemedText variant="label" style={{ color: palabrasSky.plum }}>
        {t('group.repaso')}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palabrasSky.sky },
  content: { flex: 1, gap: space.s3, paddingHorizontal: screenGutter },
  back: { flexDirection: 'row', alignItems: 'center', gap: space.s2, minHeight: size.touchMin, alignSelf: 'flex-start' },
  small: { width: MARK, height: MARK },
  title: { flexDirection: 'row', alignItems: 'center', gap: space.s4 },
  icon: {
    ...ICON_PANEL,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palabrasSky.panel,
    borderWidth: 1,
    borderColor: palabrasSky.border,
    borderRadius: radius.md,
  },
  finished: { flexDirection: 'row', alignItems: 'center', gap: space.s2, marginTop: space.s1 },
  fill: { flex: 1 },
  words: { gap: space.s2, paddingTop: space.s3, paddingBottom: space.s7 },
  fade: { position: 'absolute', left: 0, right: 0, pointerEvents: 'none' },
  fadeTop: { top: 0, height: space.s4, experimental_backgroundImage: palabrasSky.fadeTop },
  fadeBottom: { bottom: 0, height: space.s7, experimental_backgroundImage: palabrasSky.fadeBottom },
  closed: {
    alignItems: 'center',
    gap: space.s3,
    padding: space.s6,
    backgroundColor: palabrasSky.panel,
    borderWidth: 1,
    borderColor: palabrasSky.border,
    borderRadius: radius.lg,
  },
  centered: { textAlign: 'center' },
  footer: { gap: space.s2 },
  review: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s4, minHeight: size.buttonHeight, borderRadius: radius.lg },
  reviewIcon: { width: REVIEW_ICON, height: REVIEW_ICON },
});
