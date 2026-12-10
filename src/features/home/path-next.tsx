import { useTranslation } from 'react-i18next';

import { ThemedText } from '@/ui/themed-text';

import type { HomePath } from './home-path';

/** Where the next "Empezar" leads on the path, under the Aprender card: the step, a review, or the end of the path. */
export function PathNext({ path }: { path: HomePath }) {
  const { t } = useTranslation();
  const text =
    path.kind === 'step'
      ? t('home.pathStep', { group: path.groupTitle, part: path.part, step: path.step, steps: path.steps, zone: path.zone })
      : t(path.kind === 'review' ? 'home.pathReview' : 'home.pathDone');
  return (
    <ThemedText variant="caption" color="starText">
      {text}
    </ThemedText>
  );
}
