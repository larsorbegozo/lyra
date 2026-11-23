import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { APP_NAME } from '@/ui/brand';

// Placeholder until the design session (design/DESIGN.md).
export default function Index() {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{APP_NAME}</Text>
      <Text>{t('app.tagline')}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 32, fontWeight: '700' },
});
