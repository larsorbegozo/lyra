import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/ui/button';

/** Delete, asked twice: the first press changes the label to the question, the second does it. */
export function DeleteButton({ label, onDelete }: { label: string; onDelete: () => void }) {
  const { t } = useTranslation();
  const [asking, setAsking] = useState(false);
  return <Button variant="danger" label={asking ? t('decks.deleteConfirm') : label} onPress={asking ? onDelete : () => setAsking(true)} />;
}
