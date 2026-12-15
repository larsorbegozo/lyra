import type { StoredWord } from '@/data/word-repository';

// How a word's texts are shown. A pack may give a word a citation form, the way it is named on its own (an English verb
// as "to eat"): screens show it everywhere the word stands alone, never inside a sentence. A word can also have several
// translations, synonyms and gender or number variants: screens show the first and the rest only where a word is
// presented (design/DESIGN.md §11, One translation on screen). All of them still count when a game makes sure no two options are right.

export const shownTerm = (word: StoredWord): string => word.citationForm ?? word.term;

/** What the citation form puts before the term ("to "), or "" when there is none or it is not a prefix. */
export const citationPrefix = (word: StoredWord): string =>
  word.citationForm?.endsWith(word.term) ? word.citationForm.slice(0, -word.term.length) : '';

export const shownTranslation = (word: StoredWord): string => word.translations[0];

export const otherTranslations = (word: StoredWord): readonly string[] => word.translations.slice(1);
