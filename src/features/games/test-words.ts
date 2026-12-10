// Test-only builders for session words and items, shared by the games' unit tests.
import type { SessionItem } from '@/core/session';
import type { StoredWord } from '@/data/word-repository';

export const testWord = (id: string, term = id, translations: readonly string[] = [`t-${id}`]): StoredWord => ({
  id,
  term,
  translations,
  hint: null,
  definition: null,
  example: null,
  exampleTranslation: null,
  exampleOrder: null,
  audio: null,
  exampleAudio: null,
  exampleSlowAudio: null,
  soundsLike: [],
  partOfSpeech: null,
  citationForm: null,
  packId: 'en:es',
  chapterId: null,
});

export const testItem = (
  wordId: string,
  kind: SessionItem['kind'] = 'new',
  retry = false,
  round?: SessionItem['round'],
): SessionItem => ({
  wordId,
  kind,
  retry,
  purpose: 'study',
  ...(round === undefined ? {} : { round }),
});

export const dictionary = (list: readonly StoredWord[]): Map<string, StoredWord> => new Map(list.map((w) => [w.id, w]));
