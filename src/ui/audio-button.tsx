import { useTranslation } from 'react-i18next';

import { IconButton } from './icon-button';

interface AudioButtonProps {
  onPlay: () => void;
  playing: boolean;
}

/** Plays a word or example recording (design/DESIGN.md §11). */
export function AudioButton({ onPlay, playing }: AudioButtonProps) {
  const { t } = useTranslation();
  return <IconButton icon="speaker" accessibilityLabel={t('audio.listen')} onPress={onPlay} active={playing} />;
}
