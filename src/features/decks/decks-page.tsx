import { Redirect, router } from 'expo-router';
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ProfilePage } from '@/ui/profile-page';
import { screenGutter, space } from '@/ui/theme';

import { decksEnabled } from './decks-enabled';
import { useAccess } from './use-access';
import type { Access } from './use-access';

interface DecksPageProps {
  title: string;
  children: (access: Exclude<Access, 'loading'>) => ReactNode;
}

/** The frame of every screen of Mis mazos: absent from builds without it, and empty until it is known what is open. */
export function DecksPage({ title, children }: DecksPageProps) {
  const { t } = useTranslation();
  const access = useAccess();
  if (!decksEnabled) return <Redirect href="/" />;
  return (
    <ProfilePage title={title} closeLabel={t('decks.back')} onClose={() => router.back()} contentStyle={styles.content}>
      {access !== 'loading' && children(access)}
    </ProfilePage>
  );
}

/** For a screen that changes decks: without Premium it goes back to Mis mazos, which says why. */
export function EditingPage({ title, children }: { title: string; children: ReactNode }) {
  return <DecksPage title={title}>{(access) => (access === 'open' ? children : <Redirect href="/decks" />)}</DecksPage>;
}

const styles = StyleSheet.create({
  content: { gap: space.s4, paddingHorizontal: screenGutter, paddingTop: space.s4 },
});
