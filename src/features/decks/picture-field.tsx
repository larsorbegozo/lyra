import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { cardPictureFromUri } from '@/features/profile/photo-resize';
import { Button } from '@/ui/button';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { CardPicture, Picture } from './card-picture';

/** The picture a card form holds: the stored one, one just chosen and not stored yet, or none. */
export type PictureDraft = { kind: 'stored'; id: string } | { kind: 'chosen'; jpeg: string } | null;

/** The card form's picture: add one from the gallery, change it or take it off. Nothing is stored until the card is saved. */
export function PictureField({ value, onChange }: { value: PictureDraft; onChange: (value: PictureDraft) => void }) {
  const { t } = useTranslation();
  const [failed, setFailed] = useState(false);

  const choose = async () => {
    setFailed(false);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
      const uri = result.canceled ? undefined : result.assets[0]?.uri;
      if (uri !== undefined) onChange({ kind: 'chosen', jpeg: await cardPictureFromUri(uri) });
    } catch (error) {
      console.error('The picture could not be chosen.', error);
      setFailed(true);
    }
  };

  return (
    <View style={styles.field}>
      <ThemedText variant="label" color="textMuted">
        {t('decks.card.image')}
      </ThemedText>
      {value?.kind === 'stored' && <CardPicture id={value.id} />}
      {value?.kind === 'chosen' && <Picture uri={`data:image/jpeg;base64,${value.jpeg}`} />}
      <Button variant="secondary" label={t(value === null ? 'decks.card.imageAdd' : 'decks.card.imageChange')} onPress={() => void choose()} />
      {value !== null && <Button variant="ghost" label={t('decks.card.imageRemove')} onPress={() => onChange(null)} />}
      {failed && (
        <ThemedText variant="body" color="wrong" accessibilityLiveRegion="polite">
          {t('decks.card.imageFailed')}
        </ThemedText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: space.s2 },
});
