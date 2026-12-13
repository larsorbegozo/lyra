import Constants from 'expo-constants';
import { router, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import forest from '../../../assets/profile/forest.png';
import { languageName } from '@/features/languages/language-name';
import { useDatabase } from '@/features/startup/database-provider';
import { Arrive } from '@/ui/arrive';
import { profileArt } from '@/ui/profile-art';
import { RowGroup } from '@/ui/row-group';
import { SettingRow } from '@/ui/setting-row';
import { screenGutter, space, ThemeProvider, useTheme } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';
import { parseLocalDate } from '@/features/vocabulary/format-date';

import { AccountGroup } from './account-group';
import { ProfileHeader, ProfileTopBar } from './profile-header';
import { LookGroup, StudyGroup } from './settings-groups';
import { StatTiles } from './stat-tiles';
import { useAvatarLook, useProfile } from './use-profile';
import { useProfileSummary } from './use-profile-summary';
import { useSettingsChoices } from './use-settings-choices';

const open = (href: '/stats' | '/level' | '/credits') => () => router.push(href);

/**
 * Perfil (design/DESIGN.md §14 Profile), from the avatar on Inicio: who the learner is, how they are doing, and every
 * choice for this phone, in one place. Ajustes is part of it. A night screen in both themes.
 */
export function ProfileScreen() {
  const focused = useIsFocused();
  return (
    <ThemeProvider scheme="profile">
      {focused && <StatusBar style="light" />}
      <Profile />
    </ThemeProvider>
  );
}

function Profile() {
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
      <ProfileTopBar top={insets.top} onClose={() => router.back()} />
      <ScrollView>
        <ProfileHeader look={look} name={name} since={since} onEdit={() => router.push('/edit-profile')} />
        {/* The header is the screen's own scene, so it stays still; everything under it arrives. */}
        <Arrive index={0}>
          <StatTiles summary={summary} />
        </Arrive>
        <View style={styles.groups}>
          <Arrive index={1}>
            <RowGroup>
              <SettingRow
                art={profileArt.statistics}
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
                art={profileArt.level}
                title={t('level.title')}
                note={t('profile.levelNote')}
                onPress={open('/level')}
                chevron
              />
              <SettingRow art={profileArt.credits} title={t('settings.credits')} onPress={open('/credits')} chevron />
            </RowGroup>
          </Arrive>
          {settings.failed && <ThemedText variant="body">{t('settings.failed')}</ThemedText>}
          <ThemedText variant="caption" color="textMuted" style={styles.version}>
            {t('profile.version', { version: Constants.expoConfig?.version ?? '' })}
          </ThemedText>
        </View>
        {/* The forest stands on the foot of the page, behind the system bar. */}
        <Image source={forest} style={styles.forest} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  groups: { gap: space.s5, paddingHorizontal: screenGutter, paddingTop: space.s5 },
  version: { textAlign: 'center' },
  forest: { width: '100%', height: undefined, aspectRatio: 390 / 96, marginTop: space.s4 },
});
