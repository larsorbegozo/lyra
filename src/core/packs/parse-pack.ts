import { EXAMPLE_ORDERS, PACK_FORMAT_VERSION, PARTS_OF_SPEECH, SOURCE_KINDS } from './types';
import type { Pack, PackChapter, PackGroup, PackPart, PackSource, PackWord, SourceKind } from './types';

/** Thrown for a pack that breaks the format. `issues` lists every problem found, each with its path. */
export class PackFormatError extends Error {
  constructor(readonly issues: readonly string[]) {
    super(`Invalid word pack:\n${issues.map((i) => `  - ${i}`).join('\n')}`);
    this.name = 'PackFormatError';
  }
}

type JsonObject = Readonly<Record<string, unknown>>;

const LANGUAGE_CODE = /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const URL_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

/** True for a path that could leave the pack folder: absolute, a URL, a Windows path, or containing `..`. */
function isEscapingPath(path: string): boolean {
  return path.startsWith('/') || path.includes('\\') || URL_SCHEME.test(path) || path.split('/').includes('..');
}

function isRecord(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Collects problems instead of throwing at the first, so a content author sees them all at once. */
class Checker {
  readonly issues: string[] = [];

  fail(path: string, message: string): void {
    this.issues.push(`${path}: ${message}`);
  }

  object(value: unknown, path: string, allowed: readonly string[]): JsonObject | null {
    if (!isRecord(value)) {
      this.fail(path, 'must be an object');
      return null;
    }
    for (const key of Object.keys(value)) {
      if (!allowed.includes(key)) this.fail(`${path}.${key}`, 'unknown field (typo?)');
    }
    return value;
  }

  text(value: unknown, path: string): string | null {
    if (typeof value === 'string' && value.trim() !== '') return value;
    this.fail(path, 'must be a non-empty string');
    return null;
  }

  optionalText(value: unknown, path: string): string | undefined {
    return value === undefined ? undefined : (this.text(value, path) ?? undefined);
  }

  /** A file path inside the pack: relative, no `..`, no URL scheme, so a pack cannot point outside itself. */
  optionalAsset(value: unknown, path: string): string | undefined {
    const asset = this.optionalText(value, path);
    if (asset === undefined) return undefined;
    if (isEscapingPath(asset)) {
      this.fail(path, 'must be a relative path inside the pack');
      return undefined;
    }
    return asset;
  }

  language(value: unknown, path: string): string | null {
    if (typeof value === 'string' && LANGUAGE_CODE.test(value)) return value;
    this.fail(path, 'must be a BCP 47 language code such as "en" or "es-MX"');
    return null;
  }

  list(value: unknown, path: string): readonly unknown[] | null {
    if (Array.isArray(value) && value.length > 0) return value;
    this.fail(path, 'must be a non-empty list');
    return null;
  }
}

function parseSource(raw: unknown, path: string, c: Checker): PackSource | null {
  const o = c.object(raw, path, ['kind', 'description', 'license', 'url', 'attribution']);
  if (!o) return null;
  const kind = SOURCE_KINDS.find((k) => k === o.kind);
  if (!kind) c.fail(`${path}.kind`, `must be one of ${SOURCE_KINDS.join(', ')}`);
  const description = c.text(o.description, `${path}.description`);
  const license = c.text(o.license, `${path}.license`);
  const url = c.optionalText(o.url, `${path}.url`);
  const attribution = c.optionalText(o.attribution, `${path}.attribution`);
  if (!kind || !description || !license) return null;
  return { kind, description, license, url, attribution };
}

function parseSourceList(raw: unknown, c: Checker): PackSource[] {
  const items = c.list(raw, 'sources') ?? [];
  return items.map((s, i) => parseSource(s, `sources[${i}]`, c)).filter((s) => s !== null);
}

/** The source list of a pack on its own, for what was stored from one. Throws PackFormatError. */
export function parseSources(input: unknown): PackSource[] {
  const c = new Checker();
  const sources = parseSourceList(input, c);
  if (c.issues.length > 0) throw new PackFormatError(c.issues);
  return sources;
}

function parseWord(raw: unknown, path: string, c: Checker): PackWord | null {
  const o = c.object(raw, path, [
    'id',
    'term',
    'translations',
    'hint',
    'example',
    'exampleTranslation',
    'audio',
    'exampleAudio',
    'exampleSlowAudio',
    'image',
    'soundsLike',
    'partOfSpeech',
    'citationForm',
    'definition',
    'exampleOrder',
  ]);
  if (!o) return null;
  const id = c.text(o.id, `${path}.id`);
  const term = c.text(o.term, `${path}.term`);
  const translations = parseTextList(o.translations, `${path}.translations`, c);
  const hint = c.optionalText(o.hint, `${path}.hint`);
  const citationForm = c.optionalText(o.citationForm, `${path}.citationForm`);
  const definition = c.optionalText(o.definition, `${path}.definition`);
  const example = c.optionalText(o.example, `${path}.example`);
  const exampleTranslation = c.optionalText(o.exampleTranslation, `${path}.exampleTranslation`);
  if (exampleTranslation !== undefined && example === undefined) {
    c.fail(`${path}.exampleTranslation`, 'needs an "example" to translate');
  }
  const audio = c.optionalAsset(o.audio, `${path}.audio`);
  const exampleAudio = c.optionalAsset(o.exampleAudio, `${path}.exampleAudio`);
  if (exampleAudio !== undefined && example === undefined) {
    c.fail(`${path}.exampleAudio`, 'needs an "example" to record');
  }
  const exampleSlowAudio = c.optionalAsset(o.exampleSlowAudio, `${path}.exampleSlowAudio`);
  if (exampleSlowAudio !== undefined && example === undefined) {
    c.fail(`${path}.exampleSlowAudio`, 'needs an "example" to record');
  }
  const exampleOrder = EXAMPLE_ORDERS.find((order) => order === o.exampleOrder);
  if (o.exampleOrder !== undefined && exampleOrder === undefined) {
    c.fail(`${path}.exampleOrder`, `must be one of ${EXAMPLE_ORDERS.join(', ')}`);
  }
  if (o.exampleOrder !== undefined && example === undefined) c.fail(`${path}.exampleOrder`, 'needs an "example" to order');
  const image = c.optionalAsset(o.image, `${path}.image`);
  const soundsLike =
    o.soundsLike === undefined ? undefined : (parseTextList(o.soundsLike, `${path}.soundsLike`, c) ?? undefined);
  const partOfSpeech = PARTS_OF_SPEECH.find((kind) => kind === o.partOfSpeech);
  if (o.partOfSpeech !== undefined && partOfSpeech === undefined) {
    c.fail(`${path}.partOfSpeech`, `must be one of ${PARTS_OF_SPEECH.join(', ')}`);
  }
  if (!id || !term || !translations) return null;
  return { id, term, translations, hint, example, exampleTranslation, audio, exampleAudio, exampleSlowAudio, image, soundsLike, partOfSpeech, citationForm, definition, exampleOrder };
}

function parseChapter(raw: unknown, path: string, c: Checker): PackChapter | null {
  const o = c.object(raw, path, ['id', 'title', 'wordIds']);
  if (!o) return null;
  const id = c.text(o.id, `${path}.id`);
  const title = c.text(o.title, `${path}.title`);
  const wordIds = parseTextList(o.wordIds, `${path}.wordIds`, c);
  if (!id || !title || !wordIds) return null;
  return { id, title, wordIds };
}

function parsePart(raw: unknown, path: string, c: Checker): PackPart | null {
  const o = c.object(raw, path, ['id', 'wordIds']);
  if (!o) return null;
  const id = c.text(o.id, `${path}.id`);
  const wordIds = parseTextList(o.wordIds, `${path}.wordIds`, c);
  if (!id || !wordIds) return null;
  return { id, wordIds };
}

function parseGroup(raw: unknown, path: string, c: Checker): PackGroup | null {
  const o = c.object(raw, path, ['id', 'title', 'subtitle', 'color', 'icon', 'parts']);
  if (!o) return null;
  const id = c.text(o.id, `${path}.id`);
  const title = c.text(o.title, `${path}.title`);
  const subtitle = c.text(o.subtitle, `${path}.subtitle`);
  const color = c.optionalText(o.color, `${path}.color`);
  const icon = c.optionalText(o.icon, `${path}.icon`);
  const rawParts = c.list(o.parts, `${path}.parts`) ?? [];
  const parts = rawParts.map((part, i) => parsePart(part, `${path}.parts[${i}]`, c)).filter((part) => part !== null);
  if (!id || !title || !subtitle || parts.length === 0) return null;
  return { id, title, subtitle, color, icon, parts };
}

function parseTextList(raw: unknown, path: string, c: Checker): readonly string[] | null {
  const items = c.list(raw, path);
  if (!items) return null;
  const texts = items.map((item, i) => c.text(item, `${path}[${i}]`));
  return texts.every((t): t is string => t !== null) ? texts : null;
}

/**
 * Every kind of content a pack uses needs a recorded source and license; nothing with an unknown license ships.
 * Word lists and translations are always present, recordings and images only when some word has one.
 */
function requireSources(sources: readonly PackSource[], words: readonly PackWord[], c: Checker): void {
  const needed: SourceKind[] = ['word-list', 'translation'];
  if (words.some((w) => w.example !== undefined)) needed.push('example');
  if (words.some((w) => w.audio !== undefined || w.exampleAudio !== undefined || w.exampleSlowAudio !== undefined)) needed.push('audio');
  if (words.some((w) => w.image !== undefined)) needed.push('image');
  for (const kind of needed) {
    if (!sources.some((s) => s.kind === kind)) c.fail('sources', `needs a "${kind}" source with its license`);
  }
}

function requireUnique(ids: readonly string[], path: string, what: string, c: Checker): void {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) c.fail(path, `duplicate ${what} id "${id}"`);
    seen.add(id);
  }
}

/**
 * The units of one way of cutting the pack (its chapters, or the parts of its groups) have unique ids, and every word
 * is in exactly one of them, so nothing is left out or taught twice.
 */
function requireCoverWords(
  units: readonly (PackChapter | PackPart)[],
  path: string,
  what: string,
  words: readonly PackWord[],
  c: Checker,
): void {
  requireUnique(units.map((unit) => unit.id), path, what, c);
  const heldBy = new Map<string, string>();
  const known = new Set(words.map((word) => word.id));
  for (const unit of units) {
    for (const wordId of unit.wordIds) {
      if (!known.has(wordId)) c.fail(`${path}.${unit.id}`, `"${wordId}" is not a word of this pack`);
      const first = heldBy.get(wordId);
      if (first !== undefined) c.fail(`${path}.${unit.id}`, `"${wordId}" is already in ${what} "${first}"`);
      heldBy.set(wordId, unit.id);
    }
  }
  for (const word of words) {
    if (!heldBy.has(word.id)) c.fail(path, `word "${word.id}" is in no ${what}`);
  }
}

/** Validates data that crossed a boundary (a file, a download) and returns it typed, or throws PackFormatError. */
export function parsePack(input: unknown): Pack {
  const c = new Checker();
  const o = c.object(input, 'pack', [
    'formatVersion',
    'targetLanguage',
    'learnerLanguage',
    'version',
    'title',
    'flag',
    'sources',
    'words',
    'chapters',
    'groups',
    'starterGroupIds',
  ]);
  if (!o) throw new PackFormatError(c.issues);

  if (o.formatVersion !== PACK_FORMAT_VERSION) c.fail('formatVersion', `must be ${PACK_FORMAT_VERSION}`);
  const targetLanguage = c.language(o.targetLanguage, 'targetLanguage');
  const learnerLanguage = c.language(o.learnerLanguage, 'learnerLanguage');
  const version = o.version;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    c.fail('version', 'must be a whole number, 1 or more');
  }
  const title = c.text(o.title, 'title');
  const flag = c.optionalText(o.flag, 'flag');

  const sources = parseSourceList(o.sources, c);
  const rawWords = c.list(o.words, 'words') ?? [];
  const words = rawWords.map((w, i) => parseWord(w, `words[${i}]`, c)).filter((w) => w !== null);

  const rawChapters = c.list(o.chapters, 'chapters') ?? [];
  const chapters = rawChapters.map((chapter, i) => parseChapter(chapter, `chapters[${i}]`, c)).filter((chapter) => chapter !== null);

  const rawGroups = c.list(o.groups, 'groups') ?? [];
  const groups = rawGroups.map((group, i) => parseGroup(group, `groups[${i}]`, c)).filter((group) => group !== null);
  const starterGroupIds = parseTextList(o.starterGroupIds, 'starterGroupIds', c) ?? [];

  requireSources(sources, words, c);
  requireUnique(words.map((word) => word.id), 'words', 'word', c);
  requireCoverWords(chapters, 'chapters', 'chapter', words, c);
  requireUnique(groups.map((group) => group.id), 'groups', 'group', c);
  requireCoverWords(groups.flatMap((group) => group.parts), 'groups', 'part', words, c);
  requireUnique(starterGroupIds, 'starterGroupIds', 'group', c);
  for (const id of starterGroupIds) {
    if (!groups.some((group) => group.id === id)) c.fail('starterGroupIds', `"${id}" is not a group of this pack`);
  }

  if (c.issues.length > 0 || !targetLanguage || !learnerLanguage || !title || typeof version !== 'number') {
    throw new PackFormatError(c.issues);
  }
  return {
    formatVersion: PACK_FORMAT_VERSION,
    targetLanguage,
    learnerLanguage,
    version,
    title,
    flag,
    sources,
    words,
    chapters,
    groups,
    starterGroupIds,
  };
}
