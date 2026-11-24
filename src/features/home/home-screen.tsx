import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { router } from 'expo-router';

import { audioSource } from '@/data/audio-source';
import { countWords, listWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';
import { useClipPlayer } from '@/features/audio/use-clip-player';
import { useDatabase } from '@/features/startup/database-provider';
import { APP_NAME } from '@/ui/brand';
import { Button } from '@/ui/button';

const SAMPLE_SIZE = 5;

interface ListenButtonProps {
  /** The recording to play, or null when the pack has none (then nothing is shown). */
  clip: number | null;
  label: string;
  accessibilityLabel: string;
  onPlay: (clip: number) => void;
}

function ListenButton({ clip, label, accessibilityLabel, onPlay }: ListenButtonProps) {
  if (clip === null) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={() => onPlay(clip)}
      style={styles.listenButton}
    >
      <Text style={styles.listenText}>{label}</Text>
    </Pressable>
  );
}

// Placeholder until the design session (design/DESIGN.md): shows what is stored, so the pack can be checked on the phone.
export function HomeScreen() {
  const { t } = useTranslation();
  const { db, startupMs } = useDatabase();
  const [wordCount, setWordCount] = useState<number | null>(null);
  const [sample, setSample] = useState<readonly StoredWord[]>([]);
  const { play } = useClipPlayer();

  useEffect(() => {
    let active = true;
    Promise.all([countWords(db), listWords(db, SAMPLE_SIZE)]).then(
      ([count, words]) => {
        if (!active) return;
        setWordCount(count);
        setSample(words);
      },
      (error: unknown) => console.error('The stored words could not be read.', error),
    );
    return () => {
      active = false;
    };
  }, [db]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>{APP_NAME}</Text>
      <Text>{t('app.tagline')}</Text>
      <Button variant="primary" label={t('home.learn')} onPress={() => router.push('/session')} />
      {__DEV__ && <Button variant="ghost" label={t('dev.open')} onPress={() => router.push('/dev/components')} />}
      {wordCount !== null && (
        <>
          <Text style={styles.line}>{t('home.wordsReady', { count: wordCount })}</Text>
          <Text>{t('home.startedIn', { ms: startupMs })}</Text>
        </>
      )}
      {sample.map((word) => {
        const wordClip = audioSource(word.packId, word.audio);
        const sentenceClip = audioSource(word.packId, word.exampleAudio);
        return (
          <View key={word.id} style={styles.word}>
            <Text style={styles.term}>{`${word.term} = ${word.translations.join(' / ')}`}</Text>
            {word.example !== null && <Text>{word.example}</Text>}
            {word.exampleTranslation !== null && <Text>{word.exampleTranslation}</Text>}
            <View style={styles.listen}>
              <ListenButton
                clip={wordClip}
                label={t('home.listenWord')}
                accessibilityLabel={t('home.listenWordFor', { term: word.term })}
                onPlay={play}
              />
              <ListenButton
                clip={sentenceClip}
                label={t('home.listenSentence')}
                accessibilityLabel={t('home.listenSentenceFor', { term: word.term })}
                onPlay={play}
              />
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  title: { fontSize: 32, fontWeight: '700' },
  line: { marginTop: 16 },
  word: { alignItems: 'center', marginTop: 12 },
  term: { fontWeight: '600' },
  listen: { flexDirection: 'row', gap: 16 },
  listenButton: { minHeight: 48, minWidth: 48, justifyContent: 'center', paddingHorizontal: 8 },
  listenText: { textDecorationLine: 'underline' },
});
