import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Button } from '@/ui/button';
import { ThemedText } from '@/ui/themed-text';

import type { HomeKeys } from './home-keys';

/** Why Aprender has nothing new, under its button (design/DESIGN.md §9, Making keys visible). */
export function NoNewWords({ reason }: { reason: NonNullable<HomeKeys['noNewWords']> }) {
  const { t } = useTranslation();
  if (reason.kind === 'finish') {
    const { groupTitle, number, done, needed } = reason.next;
    return (
      <ThemedText variant="caption" color="starText">
        {t('home.noNewFinish', { group: groupTitle, part: number, done, needed })}
      </ThemedText>
    );
  }
  return (
    <>
      <ThemedText variant="caption" color="starText">
        {t('home.noNewOpen')}
      </ThemedText>
      <Button variant="secondary" label={t('home.openPart')} onPress={() => router.push('/keys')} />
    </>
  );
}
