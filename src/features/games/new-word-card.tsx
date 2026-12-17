import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { StoredWord } from '@/data/word-repository';
import type { Clip } from '@/features/audio/use-word-clips';
import { CardPicture } from '@/features/decks/card-picture';
import { WordFace } from '@/features/vocabulary/word-face';
import { GamePrompt } from '@/ui/game-prompt';
import { space } from '@/ui/theme';

/** What a new word opens with (design/DESIGN.md §14, Pixel look of the games). Mount it with `key={wordId}`. */
export function NewWordCard({ word, clip }: { word: StoredWord; clip: (path: string | null) => Clip | null }) {
  const { t } = useTranslation();
  return (
    <View style={styles.card}>
      <GamePrompt text={t('study.newWord')} />
      {word.imageId ? <CardPicture id={word.imageId} /> : null}
      <WordFace word={word} clip={clip} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: space.s6 },
});
