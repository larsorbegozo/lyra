import type { SupabaseClient } from '@supabase/supabase-js';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { BackHandler } from 'react-native';

import { firstSessionSize } from '@/core/session';
import type { StartLevel } from '@/core/session';
import { StudySessionScreen } from '@/features/games/study-session-screen';

import { SaveProgress } from './save-progress';

interface FirstSessionProps {
  level: StartLevel;
  /** Null in a build without Supabase, which has no account to offer. */
  client: SupabaseClient | null;
  /** Leaves the session before its end, back to the choices. */
  onClose: () => void;
  /** Called as the results show. Must be stable. */
  onResults: () => void;
  /** Leaves onboarding. */
  onLeave: () => void;
}

/**
 * The end of onboarding: the first session, as a guest, then the offer of an account. Android back closes the session,
 * and on the offer skips it.
 */
export function FirstSession({ level, client, onClose, onResults, onLeave }: FirstSessionProps) {
  /** The client to offer an account with, once the results were left behind. */
  const [offer, setOffer] = useState<SupabaseClient | null>(null);

  useFocusEffect(
    useCallback(() => {
      const back = BackHandler.addEventListener('hardwareBackPress', () => {
        if (offer === null) onClose();
        else onLeave();
        return true;
      });
      return () => back.remove();
    }, [offer, onClose, onLeave]),
  );

  if (offer !== null) return <SaveProgress client={offer} onLeave={onLeave} />;
  return (
    <StudySessionScreen
      plan={{ kind: 'aprender', size: firstSessionSize(level) }}
      guided={{
        onClose,
        onResults,
        onContinue: client === null ? onLeave : () => setOffer(client),
      }}
    />
  );
}
