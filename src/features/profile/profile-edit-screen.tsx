import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { AVATAR_KEYS, cleanProfileName, loadProfile, PROFILE_NAME_MAX, saveProfile } from '@/data/settings-repository';
import type { AvatarKey, Profile } from '@/data/settings-repository';
import { useSignedInEmail } from '@/features/auth/use-signed-in-email';
import { useDatabase } from '@/features/startup/database-provider';
import { requestSync } from '@/features/sync/syncer';
import { BottomSheet } from '@/ui/bottom-sheet';
import { Button } from '@/ui/button';
import { FitText } from '@/ui/fit-text';
import { Icon } from '@/ui/icon';
import { PressDown } from '@/ui/press-down';
import { radius, space, ThemeProvider, useTheme } from '@/ui/theme';
import { TextField } from '@/ui/text-field';
import { ThemedText } from '@/ui/themed-text';

import { Avatar } from './avatar';
import { avatarLook } from './avatar-drawing';
import { squarePhotoFromUri } from './photo-resize';

const CHOICE_RING = 3;
const PERSONAL_KEYS = AVATAR_KEYS.filter((key) => key === 'auto' || key === 'photo');
const CONSTELLATION_KEYS = AVATAR_KEYS.filter((key) => key !== 'auto' && key !== 'photo');

/** What a screen reader calls a choice: "Tu inicial" and "Foto" first, then the constellations by their place in the grid. */
const label = (t: TFunction, key: AvatarKey) =>
  key === 'auto'
    ? t('profile.initial')
    : key === 'photo'
      ? t('profile.photo')
      : t('profile.constellation', { number: AVATAR_KEYS.indexOf(key) - 1 });

/**
 * The sheet that edits the avatar and the name (design/DESIGN.md §14 Profile, "The editing sheet"). A choice previews
 * at once; nothing is saved until "Guardar", and closing the sheet drops it.
 */
export function ProfileEditScreen() {
  // Perfil, under the sheet, gives up its light status bar while the sheet covers it.
  return (
    <ThemeProvider scheme="profile">
      <StatusBar style="light" />
      <Sheet />
    </ThemeProvider>
  );
}

function Sheet() {
  const { t } = useTranslation();
  const { colors, size } = useTheme();
  const { db } = useDatabase();
  const email = useSignedInEmail();
  const [draft, setDraft] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    loadProfile(db).then(setDraft, (error: unknown) => {
      console.error('The profile could not be read.', error);
      setFailed(true);
    });
  }, [db]);

  const save = () => {
    if (draft === null) return;
    saveProfile(db, draft, new Date()).then(
      () => {
        // To the account, when someone is signed in.
        requestSync();
        router.back();
      },
      (error: unknown) => {
        console.error('The profile could not be saved.', error);
        setFailed(true);
      },
    );
  };

  /** Opens the system's photo picker (no permission needed), cuts a square out of the choice and previews it. */
  const choosePhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });
      const uri = result.canceled ? undefined : result.assets[0]?.uri;
      if (uri === undefined) return;
      const photo = await squarePhotoFromUri(uri);
      setDraft((current) => current && { ...current, avatar: 'photo', photo });
      setPhotoFailed(false);
    } catch (error) {
      console.error('The photo could not be chosen.', error);
      setPhotoFailed(true);
    }
  };

  const renderChoice = (key: AvatarKey) => {
    if (draft === null) return null;
    const chosen = key === draft.avatar;
    // "Foto" with no photo yet opens the picker; with one it chooses it ("Cambiar foto" picks another).
    const empty = key === 'photo' && draft.photo === null;
    return (
      <PressDown
        key={key}
        onPress={() => (empty ? void choosePhoto() : setDraft({ ...draft, avatar: key }))}
        accessibilityRole="button"
        accessibilityLabel={label(t, key)}
        accessibilityState={{ selected: chosen }}
        surfaceStyle={() => [styles.choice, { borderColor: chosen ? colors.primary : 'transparent', borderRadius: radius.pill }]}
      >
        {empty ? (
          <View style={[styles.empty, { width: size.avatarGrid, height: size.avatarGrid, backgroundColor: colors.surfaceSunken }]}>
            <Icon name="image" color={colors.textMuted} size={size.iconMd} />
          </View>
        ) : (
          <Avatar look={avatarLook(key, draft.name, email, draft.photo)} size={size.avatarGrid} />
        )}
      </PressDown>
    );
  };

  return (
    <BottomSheet closeLabel={t('profile.closeEdit')} gap={space.s3}>
      <FitText variant="title" accessibilityRole="header">
        {t('profile.editTitle')}
      </FitText>
      {draft !== null && (
        <>
          <View style={styles.preview}>
            <Avatar look={avatarLook(draft.avatar, draft.name, email, draft.photo)} size={size.avatarLg} ring />
          </View>
          <TextField
            label={t('profile.name')}
            value={draft.name}
            onChangeText={(name) => setDraft({ ...draft, name: [...name].slice(0, PROFILE_NAME_MAX).join('') })}
            maxLength={PROFILE_NAME_MAX}
            returnKeyType="done"
            onSubmitEditing={save}
            autoComplete="off"
          />
          <ThemedText variant="caption" color="textMuted" style={styles.count}>
            {t('profile.nameCount', { count: cleanProfileName(draft.name).length, max: PROFILE_NAME_MAX })}
          </ThemedText>
          {/* The learner's own first (their initial, their photo), then the eight constellations in rows of four. */}
          <View style={styles.grid}>{PERSONAL_KEYS.map(renderChoice)}</View>
          <View style={styles.grid}>{CONSTELLATION_KEYS.map(renderChoice)}</View>
          {draft.photo !== null && <Button variant="ghost" label={t('profile.photoChange')} onPress={() => void choosePhoto()} />}
          {photoFailed && (
            <ThemedText variant="body" color="wrong" accessibilityLiveRegion="polite">
              {t('profile.photoFailed')}
            </ThemedText>
          )}
          <Button variant="primary" label={t('profile.save')} onPress={save} />
        </>
      )}
      {failed && <ThemedText variant="body">{t('settings.failed')}</ThemedText>}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center', paddingVertical: space.s2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.s3 },
  // The ring sits just outside the avatar, so a chosen one is told by shape and not by color alone.
  choice: { padding: space.s1, borderWidth: CHOICE_RING },
  empty: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  count: { alignSelf: 'flex-end' },
});
