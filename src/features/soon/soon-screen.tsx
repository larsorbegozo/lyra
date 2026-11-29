import { Blur, Canvas, Group, RoundedRect } from '@shopify/react-native-skia';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/ui/icon';
import { ScreenHeader } from '@/ui/screen-header';
import { useTabBarClearance } from '@/ui/tab-bar-layout';
import { screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { SKETCHES } from './sketches';
import type { SoonFeature, Tone } from './sketches';

const BLUR = 6;

/** The future screen, drawn once and blurred. Decoration: screen readers skip it. */
function Sketch({ feature }: { feature: SoonFeature }) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const tones: Record<Tone, string> = {
    card: colors.surfaceSunken,
    ink: colors.border,
    accent: colors.primarySoft,
    star: colors.star,
  };
  return (
    <View
      style={styles.sketch}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Canvas style={styles.canvas} pointerEvents="none">
        <Group>
          <Blur blur={BLUR} />
          {width > 0 &&
            SKETCHES[feature](width - screenGutter * 2).map((shape, index) => (
              <RoundedRect
                key={index}
                x={shape.x + screenGutter}
                y={shape.y + space.s4}
                width={shape.width}
                height={shape.height}
                r={shape.radius}
                color={tones[shape.tone]}
              />
            ))}
        </Group>
      </Canvas>
    </View>
  );
}

/** What a tab opens before its feature exists (design/DESIGN.md §13, "Pronto" screens). */
function SoonScreen({ feature }: { feature: SoonFeature }) {
  const { t } = useTranslation();
  const { colors, elevation, radius, size } = useTheme();
  const insets = useSafeAreaInsets();
  const clearance = useTabBarClearance();
  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <ScreenHeader title={t(`tabs.${feature}`)} />
      <View style={[styles.body, { marginBottom: clearance }]}>
        <Sketch feature={feature} />
        {/* At large system fonts the card is taller than the room for it, so it scrolls. */}
        <ScrollView contentContainerStyle={styles.centered}>
          <View style={[styles.card, { backgroundColor: colors.surface }, elevation[2], { borderRadius: radius.xl }]}>
            <Icon name="lock" color={colors.primary} size={size.iconLg} />
            <ThemedText variant="title">{t('soon.title')}</ThemedText>
            <ThemedText variant="body" color="textMuted" style={styles.line}>
              {t(`soon.${feature}`)}
            </ThemedText>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}

export const QuestsScreen = () => <SoonScreen feature="quests" />;
export const LeaguesScreen = () => <SoonScreen feature="leagues" />;
export const CommunityScreen = () => <SoonScreen feature="community" />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { flex: 1, overflow: 'hidden' },
  centered: { flexGrow: 1, justifyContent: 'center' },
  sketch: StyleSheet.absoluteFill,
  canvas: { flex: 1 },
  card: { alignItems: 'center', gap: space.s2, margin: space.s7, padding: space.s6 },
  line: { textAlign: 'center' },
});
