import { StyleSheet, View } from 'react-native';

import { space } from '@/ui/theme';

import { choiceStatus } from './choice';
import type { ChoiceOption } from './choice';
import { OptionTile } from './option-tile';

interface ChoiceOptionsProps {
  options: readonly ChoiceOption[];
  correctWordId: string;
  chosen: string | null;
  onChoose: (optionWordId: string) => void;
}

/** The answer tiles of a pick-one game, one under the other. */
export function ChoiceOptions({ options, correctWordId, chosen, onChoose }: ChoiceOptionsProps) {
  return (
    <View style={styles.options}>
      {options.map((option) => (
        <OptionTile
          key={option.wordId}
          text={option.text}
          status={choiceStatus(correctWordId, option, chosen)}
          onPress={() => onChoose(option.wordId)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ options: { gap: space.s3 } });
