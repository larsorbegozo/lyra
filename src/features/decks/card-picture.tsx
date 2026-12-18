import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { deckImageUri } from '@/data/deck-images';
import { useDatabase } from '@/features/startup/database-provider';
import { useTheme } from '@/ui/theme';

/** A picture already at hand, as a URI. Decoration beside the card's own words, so a screen reader skips it. */
export function Picture({ uri }: { uri: string }) {
  const { radius } = useTheme();
  return <Image source={{ uri }} contentFit="contain" accessible={false} style={[styles.picture, { borderRadius: radius.lg }]} />;
}

/** The stored picture with this id. Nothing while it loads, or when it has not reached this phone yet. */
export function CardPicture({ id }: { id: string }) {
  const { db } = useDatabase();
  const [uri, setUri] = useState<string | null>(null);
  useEffect(() => {
    let current = true;
    deckImageUri(db, id).then(
      (found) => {
        if (current) setUri(found);
      },
      (error: unknown) => console.warn('A card picture could not be read.', error),
    );
    return () => {
      current = false;
    };
  }, [db, id]);
  return uri === null ? null : <Picture uri={uri} />;
}

const styles = StyleSheet.create({
  picture: { width: '100%', height: 180 },
});
