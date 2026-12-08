import { useLocalSearchParams } from 'expo-router';

import { movingScreen } from '@/features/navigation/screen-motion';
import { WordDetailScreen } from '@/features/vocabulary/word-detail-screen';

function WordRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WordDetailScreen wordId={id} />;
}

export default movingScreen(WordRoute);
