import { Stack } from 'expo-router';

import '@/i18n';
import { DatabaseProvider } from '@/features/startup/database-provider';

export default function RootLayout() {
  return (
    <DatabaseProvider>
      <Stack />
    </DatabaseProvider>
  );
}
