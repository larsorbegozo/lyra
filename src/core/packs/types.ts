// The word pack file format (version 3): one JSON file per (target language, learner's language) pair.
// Packs are content, not code: a new language pair is a new file, never a code change (CLAUDE.md, Languages).

export const PACK_FORMAT_VERSION = 3;

/** What a source record vouches for. Every kind a pack actually uses must have at least one source. */
export const SOURCE_KINDS = ['word-list', 'translation', 'example', 'audio', 'image'] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

/** Where a piece of content came from and under what license it may ship (CLAUDE.md, Content). */
export interface PackSource {
  kind: SourceKind;
  description: string;
  license: string;
  url?: string;
  attribution?: string;
}

/**
 * What kind of word it is, in the sense of its first translation. Games offer wrong answers of the same kind. `other`
 * covers pronouns, determiners, prepositions, conjunctions and set phrases.
 */
export const PARTS_OF_SPEECH = ['noun', 'verb', 'adjective', 'adverb', 'other'] as const;
export type PartOfSpeech = (typeof PARTS_OF_SPEECH)[number];

/**
 * Whether a person checked that the words of a word's example go in only one right order (`one`) or also in another
 * (`free`: "Please stand here" / "Stand here, please"). Ordena la frase only builds `one` examples (design/DESIGN.md §14).
 */
export const EXAMPLE_ORDERS = ['one', 'free'] as const;
export type ExampleOrder = (typeof EXAMPLE_ORDERS)[number];

export interface PackWord {
  /** Stable across pack versions: review events refer to it forever. Unique across all packs. */
  id: string;
  /** The word in the target language. */
  term: string;
  /**
   * Equivalent answers in the learner's language: synonyms and regional variants (`coche`, `carro`, `auto`). Any of
   * them is accepted as correct, and the first is the one shown. A different sense of the word is a different word.
   */
  translations: readonly string[];
  /**
   * Optional text that tells the learner which sense is meant, in the learner's language (for example
   * `lo contrario de izquierdo`). A game that shows words as text uses it when `findAmbiguousWords` lists the word;
   * a game that shows an image does not need it.
   */
  hint?: string;
  partOfSpeech?: PartOfSpeech;
  /** What the word means, said in the learner's language without using its translations. Games ask for the word. */
  definition?: string;
  /**
   * How the word is named on its own, when that differs from `term` (an English verb as `to eat`). `term` stays the form
   * used inside sentences.
   */
  citationForm?: string;
  example?: string;
  /** In the learner's language. Only allowed together with `example`. */
  exampleTranslation?: string;
  /** How many right orders the example's words have, once a person checked. Only allowed together with `example`. */
  exampleOrder?: ExampleOrder;
  /** Path of a recording of the term inside the pack, relative to the pack folder. */
  audio?: string;
  /** Path of a recording of the example sentence inside the pack. Only allowed together with `example`. */
  exampleAudio?: string;
  /** The example said slowly. Only allowed together with `example`. */
  exampleSlowAudio?: string;
  /** Path of an image inside the pack, relative to the pack folder. */
  image?: string;
  /**
   * Other terms of the target language that sound the same as this one (`here` / `hear`). A learner who only hears the
   * word cannot tell them apart, so a listening game never offers their meaning as a wrong answer.
   */
  soundsLike?: readonly string[];
}

/**
 * A group of words taught together: a topic at one level (design/DESIGN.md §9, docs/ARCHITECTURE.md, Chapters). The pack
 * lists its chapters in teaching order, and a chapter lists its words in the order they are taught.
 */
export interface PackChapter {
  /** Stable across pack versions, unique inside the pack. */
  id: string;
  /** In the learner's language, for example `Casa y comida 1`. */
  title: string;
  /** Ids of the words of this chapter. Every word of the pack is in exactly one chapter. */
  wordIds: readonly string[];
}

/** The words of one part of a group, in the order they are taught. Parts open one at a time, in order. */
export interface PackPart {
  /** Stable across pack versions, unique inside the pack. A published part is never re-cut. */
  id: string;
  wordIds: readonly string[];
}

/**
 * Every word of one topic: one constellation, opened in parts (docs/ARCHITECTURE.md, Word groups and keys). New words
 * are taught from open parts; the sky and the placement test still go by chapters.
 */
export interface PackGroup {
  /** The topic id. */
  id: string;
  /** In the learner's language, for example `Casa`. */
  title: string;
  /** In the learner's language: describes the group when the learner chooses it. */
  subtitle: string;
  /** Keys of the app's category colors and group icons. A key the app does not know gets its plain look. */
  color?: string;
  icon?: string;
  parts: readonly PackPart[];
}

export interface Pack {
  formatVersion: typeof PACK_FORMAT_VERSION;
  /** BCP 47 code of the language taught, for example `en`. */
  targetLanguage: string;
  /** BCP 47 code of the language the translations are written in, for example `es`. */
  learnerLanguage: string;
  /** Increases with every release of this pack. */
  version: number;
  title: string;
  /**
   * Key of the flag the language menu shows for the language taught (design/DESIGN.md §14, Language menu). The pack
   * chooses it, so no code maps a language to a country. A key the app does not know gets a plain mark.
   */
  flag?: string;
  sources: readonly PackSource[];
  words: readonly PackWord[];
  /** In teaching order: the order new words are taught is the chapters' order, then each chapter's `wordIds`. */
  chapters: readonly PackChapter[];
  /** Every word of the pack is in exactly one part of one group. */
  groups: readonly PackGroup[];
  /** The groups suggested to a new learner, who can choose others. */
  starterGroupIds: readonly string[];
}
