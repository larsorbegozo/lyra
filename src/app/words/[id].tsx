import { useLocalSearchParams } from 'expo-router';

import { WordDetailScreen } from '@/features/vocabulary/word-detail-screen';

export default function WordRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WordDetailScreen wordId={id} />;
}
