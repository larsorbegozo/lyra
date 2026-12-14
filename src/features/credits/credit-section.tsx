import type { ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { creditsArt } from '@/ui/profile-art';
import { PressDown } from '@/ui/press-down';
import { invisible, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

const ART = 34;
/** The height of a section's header, in dp. */
const HEADER = 64;

interface CreditSectionProps {
  art: number;
  title: string;
  open: boolean;
  onToggle: () => void;
  /** Shown while open, each child under its own hairline. */
  children: ReactNode;
}

/** A card of Créditos that opens and closes from its header (design/DESIGN.md §14). */
export function CreditSection({ art, title, open, onToggle, children }: CreditSectionProps) {
  const { colors, elevation, radius } = useTheme();
  return (
    <View style={[elevation[1], styles.card, { backgroundColor: colors.surface, borderRadius: radius.xl }]}>
      <PressDown
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ expanded: open }}
        surfaceStyle={(pressed) => [styles.header, { backgroundColor: pressed ? colors.primarySoft : invisible(colors.primarySoft) }]}
      >
        <Image source={art} style={styles.art} />
        <ThemedText variant="heading" style={styles.title}>
          {title}
        </ThemedText>
        <Image source={creditsArt.expand} style={[styles.expand, open && styles.opened]} />
      </PressDown>
      {open && <View style={styles.body}>{children}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.s4, minHeight: HEADER, paddingHorizontal: space.s5 },
  art: { width: ART, height: ART },
  title: { flex: 1 },
  expand: { width: 16, height: 16 },
  opened: { transform: [{ rotate: '180deg' }] },
  body: { paddingHorizontal: space.s5, paddingBottom: space.s4 },
});
