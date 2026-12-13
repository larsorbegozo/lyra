import { useTranslation } from 'react-i18next';

import { IconButton } from './icon-button';
import { useTheme } from './theme';

interface AudioButtonProps {
  onPlay: () => void;
  playing: boolean;
  /** What a screen reader says. Defaults to "Escuchar"; say what plays when there is more than one button. */
  accessibilityLabel?: string;
  /** The big button of a listening game. */
  large?: boolean;
  /** The recording said slowly: a turtle instead of the speaker. */
  slow?: boolean;
}

/** Plays a word or example recording (design/DESIGN.md §11). */
export function AudioButton({ onPlay, playing, accessibilityLabel, large, slow }: AudioButtonProps) {
  const { t } = useTranslation();
  const disc = useTheme().raised !== null;
  return <IconButton disc={disc} icon={slow ? 'turtle' : 'speaker'} accessibilityLabel={accessibilityLabel ?? t('audio.listen')} onPress={onPlay} active={playing} large={large} />;
}
