import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { countWords, listWords } from '@/data/word-repository';
import type { StoredWord } from '@/data/word-repository';
import { useDatabase } from '@/features/startup/database-provider';
import { APP_NAME } from '@/ui/brand';

const SAMPLE_SIZE = 5;

// Placeholder until the design session (design/DESIGN.md): shows what is stored, so the pack can be checked on the phone.
export function HomeScreen() {
  const { t } = useTranslation();
  const { db, startupMs } = useDatabase();
  const [wordCount, setWordCount] = useState<number | null>(null);
  const [sample, setSample] = useState<readonly StoredWord[]>([]);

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
      {wordCount !== null && (
        <>
          <Text style={styles.line}>{t('home.wordsReady', { count: wordCount })}</Text>
          <Text>{t('home.startedIn', { ms: startupMs })}</Text>
        </>
      )}
      {sample.map((word) => (
        <View key={word.id} style={styles.word}>
          <Text style={styles.term}>{`${word.term} = ${word.translations.join(' / ')}`}</Text>
          {word.example !== null && <Text>{word.example}</Text>}
          {word.exampleTranslation !== null && <Text>{word.exampleTranslation}</Text>}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 },
  title: { fontSize: 32, fontWeight: '700' },
  line: { marginTop: 16 },
  word: { alignItems: 'center', marginTop: 12 },
  term: { fontWeight: '600' },
});
