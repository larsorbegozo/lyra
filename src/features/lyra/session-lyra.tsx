import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LyraSays } from './lyra-says';
import { SESSION_POSE, sessionMoment } from './session-moment';
import type { SessionAnswers } from './session-moment';

const LINES = ['a', 'b', 'c'] as const;

/** Lyra on a session's results: she reacts to how it went, with one of three lines picked as the screen appears. */
export function SessionLyra({ answers, keysEarned }: { answers: SessionAnswers; keysEarned: number }) {
  const { t } = useTranslation();
  const [variant] = useState(() => LINES[Math.floor(Math.random() * LINES.length)] ?? 'a');
  const moment = sessionMoment(answers, keysEarned);
  return <LyraSays pose={SESSION_POSE[moment]} line={t(`study.lyra.${moment}.${variant}`)} />;
}
