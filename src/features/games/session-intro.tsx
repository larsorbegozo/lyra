import { Image, Pressable, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';

import { GroupIcon } from '@/ui/group-icon';
import { NightScreen } from '@/ui/night-screen';
import { duration, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { topicArt } from '@/ui/topic-art';

/** What the screen that starts a session says it is about to study. */
export interface SessionIntroInfo {
  icon: string;
  /** The group's name, or "Repaso" for a review of the path. */
  name: string;
  /** The part's number inside its group; a review has none. */
  number?: string;
}

const fade = FadeIn.duration(duration.base).reduceMotion(ReduceMotion.Never);

/** The icon and name shown for a moment before a session of the path (design/DESIGN.md §14); a tap goes on at once. */
export function SessionIntro({ icon, name, number, onDone }: SessionIntroInfo & { onDone: () => void }) {
  const { t } = useTranslation();
  const part = number === undefined ? null : t('group.partShort', { part: number });
  return (
    <NightScreen seed={name}>
      <Pressable
        onPress={onDone}
        style={styles.screen}
        accessibilityRole="button"
        accessibilityLabel={part === null ? name : `${name}, ${part}`}
      >
        <Animated.View entering={fade} style={styles.block}>
          <Icon icon={icon} />
          <ThemedText variant="title" style={styles.text}>
            {name}
          </ThemedText>
          {part === null ? null : (
            <ThemedText variant="body" color="textMuted">
              {part}
            </ThemedText>
          )}
        </Animated.View>
      </Pressable>
    </NightScreen>
  );
}

// Its own component, so it reads the night screen's colors.
function Icon({ icon }: { icon: string }) {
  const { colors } = useTheme();
  const art = topicArt(icon);
  if (art !== null) return <Image source={art} style={styles.art} />;
  return <GroupIcon name={icon} color={colors.starlight} size={ICON} />;
}

/** Twice the art's size, so its pixels stay square. */
const ICON = 96;

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.s6 },
  block: { alignItems: 'center', gap: space.s3 },
  text: { textAlign: 'center' },
  art: { width: ICON, height: ICON },
});
