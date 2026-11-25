import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import type { GameResult } from '@/core/learning';
import { haptics, play } from '@/ui/haptics';
import { space } from '@/ui/theme';

import { MATCH_EXIT_MS, MatchTile } from './match-tile';
import type { MatchTileStatus } from './match-tile';
import { isRoundComplete, startRound, tap, WORD_MATCH } from './round';
import type { MatchPair, MatchSide, RoundState } from './round';

interface WordMatchBoardProps {
  pairs: readonly MatchPair[];
  /** Called once per rated word, when it is matched. */
  onResult: (result: GameResult) => void;
  /** Called after the last pair has finished its exit animation. */
  onComplete: () => void;
}

/** How long a wrong pair shows its X before both tiles return to play (design/DESIGN.md §14). */
const WRONG_MS = 600;

type Flash = { term: string; translation: string } | null;

/** Wall-clock milliseconds for response times. Read in event handlers only, never while rendering. */
const clock = (): number => Date.now();

function statusOf(round: RoundState, flash: Flash, side: MatchSide, wordId: string): MatchTileStatus {
  if (round.matched.has(wordId)) return 'matched';
  if (flash !== null && flash[side] === wordId) return 'wrong';
  if (round.selected?.side === side && round.selected.wordId === wordId) return 'selected';
  return 'idle';
}

/** Word Match: terms on the start side, shuffled translations on the end side. Tap one, then its pair. */
export function WordMatchBoard({ pairs, onResult, onComplete }: WordMatchBoardProps) {
  const { t } = useTranslation();
  const [round, setRound] = useState(() => startRound(pairs, clock()));
  const [flash, setFlash] = useState<Flash>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const later = (ms: number, run: () => void) => {
    timers.current.push(setTimeout(run, ms));
  };

  const onTap = (side: MatchSide, wordId: string) => {
    const { state, outcome } = tap(round, side, wordId, clock());
    setRound(state);
    if (outcome.kind === 'mismatch') {
      play(haptics.wrong);
      setFlash({
        term: outcome.termWordId,
        translation: outcome.translationWordId,
      });
      later(WRONG_MS, () => setFlash((current) => (current?.term === outcome.termWordId ? null : current)));
    } else if (outcome.kind === 'match') {
      play(haptics.correct);
      setFlash(null);
      if (outcome.pair.rated) {
        onResult({
          wordId: outcome.pair.wordId,
          ...WORD_MATCH,
          correct: outcome.correct,
          hintsUsed: 0,
          responseTimeMs: outcome.responseTimeMs,
        });
      }
      if (isRoundComplete(state)) later(MATCH_EXIT_MS, onComplete);
    }
  };

  const label = (pair: MatchPair) =>
    pair.hint === null ? pair.term : t('wordMatch.withHint', { term: pair.term, hint: pair.hint });

  // Laid out in rows, not two independent columns: the two tiles in a row always share a height, so when one answer
  // wraps to more lines the columns stay aligned (rows are not pairs; the translations are shuffled).
  return (
    <View style={styles.board}>
      {pairs.map((pair, row) => {
        const translation = round.translationOrder[row];
        return (
          <View key={pair.wordId} style={styles.row}>
            <MatchTile
              text={label(pair)}
              column="start"
              status={statusOf(round, flash, 'term', pair.wordId)}
              onPress={() => onTap('term', pair.wordId)}
            />
            <MatchTile
              text={translation.translation}
              column="end"
              status={statusOf(round, flash, 'translation', translation.wordId)}
              onPress={() => onTap('translation', translation.wordId)}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { gap: space.s3 },
  row: { flexDirection: 'row', gap: space.s3 },
});
