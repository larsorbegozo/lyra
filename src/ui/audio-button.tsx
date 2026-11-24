import { useTranslation } from 'react-i18next';

import { IconButton } from './icon-button';

interface AudioButtonProps {
  onPlay: () => void;
  playing: boolean;
  /** What a screen reader says. Defaults to "Escuchar"; say what plays when there is more than one button. */
  accessibilityLabel?: string;
}

/** Plays a word or example recording (design/DESIGN.md §11). */
export function AudioButton({ onPlay, playing, accessibilityLabel }: AudioButtonProps) {
  const { t } = useTranslation();
  return <IconButton icon="speaker" accessibilityLabel={accessibilityLabel ?? t('audio.listen')} onPress={onPlay} active={playing} />;
}
