import Constants from 'expo-constants';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { useDatabase } from '@/features/startup/database-provider';
import { Arrive } from '@/ui/arrive';
import { profileArt } from '@/ui/profile-art';
import { ProfilePage } from '@/ui/profile-page';
import { RowGroup } from '@/ui/row-group';
import { SettingRow } from '@/ui/setting-row';
import { screenGutter, space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { LookGroup, StudyGroup } from './settings-groups';
import { useSettingsChoices } from './use-settings-choices';

const open = (href: '/credits' | '/motion-lab') => () => router.push(href);

/**
 * Ajustes (design/DESIGN.md §14), from the gear on Inicio: every choice for this phone. Perfil keeps who the learner is
 * and how they are doing; this keeps how the app behaves.
 */
export function SettingsScreen() {
  const { t } = useTranslation();
  const { db } = useDatabase();
  const settings = useSettingsChoices(db);

  return (
    <ProfilePage title={t('settings.title')} closeLabel={t('profile.back')} onClose={() => router.back()}>
      <View style={styles.groups}>
        <Arrive index={0}>
          <StudyGroup db={db} settings={settings} />
        </Arrive>
        <Arrive index={1}>
          <LookGroup settings={settings} />
        </Arrive>
        <Arrive index={2}>
          <RowGroup>
            <SettingRow art={profileArt.credits} title={t('settings.credits')} onPress={open('/credits')} chevron />
            {/* Development builds only: tuning screen and app motion (design/DESIGN.md §6). */}
            {__DEV__ && <SettingRow title={t('motionLab.title')} onPress={open('/motion-lab')} chevron />}
          </RowGroup>
        </Arrive>
        {settings.failed && <ThemedText variant="body">{t('settings.failed')}</ThemedText>}
        <ThemedText variant="caption" color="textMuted" style={styles.version}>
          {t('settings.version', { version: Constants.expoConfig?.version ?? '' })}
        </ThemedText>
      </View>
    </ProfilePage>
  );
}

const styles = StyleSheet.create({
  groups: { gap: space.s5, paddingHorizontal: screenGutter, paddingTop: space.s5 },
  version: { textAlign: 'center' },
});
