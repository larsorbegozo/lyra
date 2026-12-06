import Constants from 'expo-constants';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { languageName } from '@/features/languages/language-name';
import { useDatabase } from '@/features/startup/database-provider';
import { Arrive } from '@/ui/arrive';
import { RowGroup } from '@/ui/row-group';
import { SettingRow } from '@/ui/setting-row';
import { horizon, screenGutter, space, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { parseLocalDate } from '@/features/vocabulary/format-date';

import { AccountGroup } from './account-group';
import { ProfileHeader } from './profile-header';
import { LookGroup, StudyGroup } from './settings-groups';
import { StatTiles } from './stat-tiles';
import { useAvatarLook, useProfile } from './use-profile';
import { useProfileSummary } from './use-profile-summary';
import { useSettingsChoices } from './use-settings-choices';

/** How far above the content, in dp, the sky reaches: more than any pull can show. */
const OVERSCROLL = 1000;

const open = (href: '/stats' | '/level' | '/credits') => () => router.push(href);

/**
 * Perfil (design/DESIGN.md §14 Profile), from the avatar on Inicio: who the learner is, how they are doing, and every
 * choice for this phone, in one place. Ajustes is part of it.
 */
export function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { db } = useDatabase();
  const profile = useProfile(db);
  const look = useAvatarLook(profile);
  const summary = useProfileSummary(db);
  const settings = useSettingsChoices(db);
  const name = profile.status === 'ready' ? profile.data.name : '';

  const data = summary.status === 'ready' ? summary.data : null;
  const since =
    data?.targetLanguage != null && data.since !== null
      ? t('profile.since', {
          language: languageName(t, data.targetLanguage),
          month: new Intl.DateTimeFormat(i18n.language, { month: 'long', year: 'numeric' }).format(parseLocalDate(data.since)),
        })
      : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space.s6 }}>
        {/* Pulling the screen down past its top shows the sky, not the page behind it. */}
        <View pointerEvents="none" style={styles.overscroll} />
        <ProfileHeader
          look={look}
          name={name}
          since={since}
          top={insets.top}
          onClose={() => router.back()}
          onEdit={() => router.push('/edit-profile')}
        />
        {/* The header is the screen's own sky, so it stays still; everything under it arrives. */}
        <Arrive index={0}>
          <StatTiles summary={summary} />
        </Arrive>
        <View style={styles.groups}>
          <Arrive index={1}>
            <RowGroup>
              <SettingRow
                icon="chart"
                tone="sky"
                title={t('profile.stats')}
                note={t('profile.statsNote')}
                onPress={open('/stats')}
                chevron
              />
            </RowGroup>
          </Arrive>
          <Arrive index={2}>
            <StudyGroup db={db} settings={settings} />
          </Arrive>
          <Arrive index={3}>
            <LookGroup settings={settings} />
          </Arrive>
          <Arrive index={4}>
            <AccountGroup />
          </Arrive>
          <Arrive index={5}>
            <RowGroup title={t('profile.sectionMore')}>
              <SettingRow
                icon="steps"
                tone="violet"
                title={t('level.title')}
                note={t('profile.levelNote')}
                onPress={open('/level')}
                chevron
              />
              <SettingRow icon="info" tone="cocoa" title={t('settings.credits')} onPress={open('/credits')} chevron />
            </RowGroup>
          </Arrive>
          {settings.failed && <ThemedText variant="body">{t('settings.failed')}</ThemedText>}
          <ThemedText variant="caption" color="textMuted" style={styles.version}>
            {t('profile.version', { version: Constants.expoConfig?.version ?? '' })}
          </ThemedText>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  overscroll: { position: 'absolute', top: -OVERSCROLL, left: 0, right: 0, height: OVERSCROLL, backgroundColor: horizon.light.colors[0] },
  groups: { gap: space.s5, paddingHorizontal: screenGutter, paddingTop: space.s5 },
  version: { textAlign: 'center' },
});
