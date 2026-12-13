import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { FitText } from '@/ui/fit-text';
import { GamePrompt } from '@/ui/game-prompt';
import { space } from '@/ui/theme';
import { ThemedText } from '@/ui/themed-text';

import { ChoiceOptions } from '../games/choice/choice-options';
import { shownTerm } from '../vocabulary/word-text';
import type { ChooseQuestion } from './question';
import { useCardAnswer } from './use-card-answer';
import type { CardProps } from './use-card-answer';

type ChooseCardProps = { question: ChooseQuestion } & CardProps;

/** Elige entre 4: Elige el significado against the clock, with no sheet and no recording. The first tap answers. */
export function ChooseCard({ question: { word, options }, onAnswer, onComplete }: ChooseCardProps) {
  const { t } = useTranslation();
  const { given, answer } = useCardAnswer<string>(word.id, shownTerm(word), { onAnswer, onComplete });

  return (
    <View style={styles.block}>
      <GamePrompt emblem="hourglass" text={t('contrarreloj.choosePrompt')} />
      <View style={styles.word}>
        <FitText variant="wordHero" color="headword" accessibilityRole="header" style={styles.centered}>
          {shownTerm(word)}
        </FitText>
        {word.hint !== null && (
          <ThemedText variant="body" color="textMuted" style={styles.centered}>
            {word.hint}
          </ThemedText>
        )}
      </View>
      <ChoiceOptions
        options={options}
        correctWordId={word.id}
        chosen={given?.value ?? null}
        onChoose={(optionWordId) => answer(optionWordId, optionWordId === word.id)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { flexGrow: 1, gap: space.s6 },
  word: { flexGrow: 1, justifyContent: 'center', gap: space.s2 },
  centered: { textAlign: 'center' },
});
