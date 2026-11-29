// Escribe la palabra (design/DESIGN.md §14): how a typed answer compares with the word, as plain data. The rules never
// name a language; the pack's target language only decides how letters change case.

import type { StoredWord } from '@/data/word-repository';

import { shownTranslation } from '../../vocabulary/word-text';
import { meaningKey } from '../meaning-key';

export type AnswerVerdict =
  /** The word, give or take case, spacing and apostrophe style. */
  | 'exact'
  /** One typo, or marks missing or wrong: worth one more try. */
  | 'close'
  /** A different word that also means what was asked: try again, no penalty. */
  | 'other-word'
  | 'wrong';

/** Shorter words get no typo allowance: one letter apart is too often a different word. */
const MIN_LENGTH_FOR_TYPO = 5;

/** Composed letters and one apostrophe style: keyboards differ in both. */
export const sameSpelling = (text: string): string => text.normalize('NFC').replace(/[‘’ʼ]/g, "'");

const normalized = (text: string, language: string): string =>
  sameSpelling(text)
    .trim()
    .replace(/\s+/g, ' ')
    .toLocaleLowerCase(language);

// Only in these scripts are marks accents on a letter; in others (kana voicing, vowel signs) they make another sound.
const ACCENTED_LETTER = /([\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}])\p{M}+/gu;

const withoutAccents = (text: string): string => text.normalize('NFD').replace(ACCENTED_LETTER, '$1');

/** Whether one letter added, missing or changed, or two neighbors swapped, turns `a` into `b`. */
function isOneTypoApart(a: string, b: string): boolean {
  const left = Array.from(a);
  const right = Array.from(b);
  let start = 0;
  while (start < left.length && left[start] === right[start]) start += 1;
  let leftEnd = left.length;
  let rightEnd = right.length;
  while (leftEnd > start && rightEnd > start && left[leftEnd - 1] === right[rightEnd - 1]) {
    leftEnd -= 1;
    rightEnd -= 1;
  }
  const leftRest = leftEnd - start;
  const rightRest = rightEnd - start;
  if (leftRest <= 1 && rightRest <= 1) return leftRest + rightRest > 0;
  return leftRest === 2 && rightRest === 2 && left[start] === right[start + 1] && left[start + 1] === right[start];
}

/** The terms of the words in `pool` that also answer the prompt for `word`, which shows its first translation. */
export function alternativeTerms(word: StoredWord, pool: readonly StoredWord[]): string[] {
  const asked = meaningKey(shownTranslation(word));
  return pool.filter((other) => other.translations.some((text) => meaningKey(text) === asked)).map((other) => other.term);
}

/**
 * What was typed without the citation prefix ("to ") the learner may or may not write: both count. The other rules then
 * judge the word itself, so the prefix never earns a typo allowance.
 */
export function withoutPrefix(typed: string, prefix: string, targetLanguage: string): string {
  const lead = normalized(prefix, targetLanguage);
  const text = typed.trim().replace(/\s+/g, ' ');
  return lead !== '' && normalized(text, targetLanguage).startsWith(`${lead} `) ? text.slice(lead.length + 1) : text;
}

export function checkAnswer(
  typed: string,
  term: string,
  alternatives: readonly string[],
  targetLanguage: string,
  prefix = '',
): AnswerVerdict {
  const answer = normalized(withoutPrefix(typed, prefix, targetLanguage), targetLanguage);
  const expected = normalized(term, targetLanguage);
  if (answer === expected) return 'exact';
  if (alternatives.some((other) => normalized(other, targetLanguage) === answer)) return 'other-word';
  if (withoutAccents(answer) === withoutAccents(expected)) return 'close';
  const longEnough = Array.from(expected).length >= MIN_LENGTH_FOR_TYPO;
  return longEnough && isOneTypoApart(answer, expected) ? 'close' : 'wrong';
}
