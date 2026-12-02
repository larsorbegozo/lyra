import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';

import { AVATAR_KEYS, cleanProfileName, loadProfile, PROFILE_NAME_MAX, saveProfile } from '@/data/settings-repository';
import type { AvatarKey } from '@/data/settings-repository';
import { useSignedInEmail } from '@/features/auth/use-signed-in-email';
import { requestSync } from '@/features/sync/syncer';
import { useDatabase } from '@/features/startup/database-provider';
import { BottomSheet } from '@/ui/bottom-sheet';
import { Button } from '@/ui/button';
import { FitText } from '@/ui/fit-text';
import { PressDown } from '@/ui/press-down';
import { radius, space, useTheme } from '@/ui/theme';
import { TextField } from '@/ui/text-field';
import { ThemedText } from '@/ui/themed-text';

import { Avatar } from './avatar';
import { avatarDrawing } from './avatar-drawing';

const GRID_COLUMNS = 3;
const CHOICE_RING = 3;

/** What a screen reader calls a choice: "Tu inicial" first, then the constellations by their place in the grid. */
const label = (t: TFunction, key: AvatarKey) =>
  key === 'auto' ? t('profile.initial') : t('profile.constellation', { number: AVATAR_KEYS.indexOf(key) });

/**
 * The sheet that edits the avatar and the name (design/DESIGN.md §14 Profile, "The editing sheet"). A choice previews
 * at once; nothing is saved until "Guardar", and closing the sheet drops it.
 */
export function ProfileEditScreen() {
  const { t } = useTranslation();
  const { colors, size } = useTheme();
  // Three choices a row, so nine make three even rows.
  const choiceSide = size.avatarGrid + 2 * (space.s1 + CHOICE_RING);
  const { db } = useDatabase();
  const email = useSignedInEmail();
  const [draft, setDraft] = useState<{ name: string; avatar: AvatarKey } | null>(null);
  const [failed, setFailed] = useState(false);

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

  return (
    <BottomSheet closeLabel={t('profile.closeEdit')} gap={space.s3}>
      <FitText variant="title" accessibilityRole="header">
        {t('profile.editTitle')}
      </FitText>
      {draft !== null && (
        <>
          <View style={styles.preview}>
            <Avatar drawing={avatarDrawing(draft.avatar, draft.name, email)} size={size.avatarLg} ring />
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
          <View style={[styles.grid, { width: GRID_COLUMNS * choiceSide + (GRID_COLUMNS - 1) * space.s4 }]}>
            {AVATAR_KEYS.map((key) => {
              const chosen = key === draft.avatar;
              return (
                <PressDown
                  key={key}
                  onPress={() => setDraft({ ...draft, avatar: key })}
                  accessibilityRole="button"
                  accessibilityLabel={label(t, key)}
                  accessibilityState={{ selected: chosen }}
                  surfaceStyle={() => [
                    styles.choice,
                    { borderColor: chosen ? colors.primary : 'transparent', borderRadius: radius.pill },
                  ]}
                >
                  <Avatar drawing={avatarDrawing(key, draft.name, email)} size={size.avatarGrid} />
                </PressDown>
              );
            })}
          </View>
          <Button variant="primary" label={t('profile.save')} onPress={save} />
        </>
      )}
      {failed && <ThemedText variant="body">{t('settings.failed')}</ThemedText>}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center', paddingVertical: space.s2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', alignSelf: 'center', gap: space.s4 },
  // The ring sits just outside the avatar, so a chosen one is told by shape and not by color alone.
  choice: { padding: space.s1, borderWidth: CHOICE_RING },
  count: { alignSelf: 'flex-end' },
});
