import type { StoredWord } from '@/data/word-repository';

// A word can have several translations: synonyms and gender or number variants (content glosses). Screens show the
// first; the rest are shown only where a word is presented (design/DESIGN.md §11, GameCard). All of them still count
// when a game makes sure no two options are right.

export const shownTranslation = (word: StoredWord): string => word.translations[0] ?? '';

export const otherTranslations = (word: StoredWord): readonly string[] => word.translations.slice(1);
