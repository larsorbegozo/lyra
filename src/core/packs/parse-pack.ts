import { PACK_FORMAT_VERSION, SOURCE_KINDS } from './types';
import type { Pack, PackSource, PackWord, SourceKind } from './types';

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

function parseWord(raw: unknown, path: string, c: Checker): PackWord | null {
  const o = c.object(raw, path, [
    'id',
    'term',
    'translations',
    'hint',
    'example',
    'exampleTranslation',
    'audio',
    'image',
  ]);
  if (!o) return null;
  const id = c.text(o.id, `${path}.id`);
  const term = c.text(o.term, `${path}.term`);
  const translations = parseTranslations(o.translations, `${path}.translations`, c);
  const hint = c.optionalText(o.hint, `${path}.hint`);
  const example = c.optionalText(o.example, `${path}.example`);
  const exampleTranslation = c.optionalText(o.exampleTranslation, `${path}.exampleTranslation`);
  if (exampleTranslation !== undefined && example === undefined) {
    c.fail(`${path}.exampleTranslation`, 'needs an "example" to translate');
  }
  const audio = c.optionalAsset(o.audio, `${path}.audio`);
  const image = c.optionalAsset(o.image, `${path}.image`);
  if (!id || !term || !translations) return null;
  return { id, term, translations, hint, example, exampleTranslation, audio, image };
}

function parseTranslations(raw: unknown, path: string, c: Checker): readonly string[] | null {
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
  if (words.some((w) => w.audio !== undefined)) needed.push('audio');
  if (words.some((w) => w.image !== undefined)) needed.push('image');
  for (const kind of needed) {
    if (!sources.some((s) => s.kind === kind)) c.fail('sources', `needs a "${kind}" source with its license`);
  }
}

function requireUniqueIds(words: readonly PackWord[], c: Checker): void {
  const seen = new Set<string>();
  for (const word of words) {
    if (seen.has(word.id)) c.fail('words', `duplicate word id "${word.id}"`);
    seen.add(word.id);
  }
}

/**
 * A learner must always be able to tell which sense a card means. Two words that share a term (`right`, correct vs
 * the side) or a translation (`mañana`, morning vs tomorrow) would look identical in one direction of a game, so
 * each of them needs a hint. Matching ignores case and surrounding spaces.
 */
function requireHintsWhereAmbiguous(words: readonly PackWord[], c: Checker): void {
  const sharing = new Map<string, PackWord[]>();
  const add = (key: string, word: PackWord) => sharing.set(key, [...(sharing.get(key) ?? []), word]);
  for (const word of words) {
    add(`term "${word.term.trim().toLowerCase()}"`, word);
    for (const translation of new Set(word.translations.map((t) => t.trim().toLowerCase()))) {
      add(`translation "${translation}"`, word);
    }
  }
  const reported = new Set<string>();
  for (const [what, group] of sharing) {
    if (group.length < 2) continue;
    for (const word of group) {
      if (word.hint !== undefined || reported.has(word.id)) continue;
      reported.add(word.id);
      c.fail('words', `"${word.id}" needs a "hint": it shares ${what} with another word`);
    }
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
    'sources',
    'words',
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

  const rawSources = c.list(o.sources, 'sources') ?? [];
  const sources = rawSources.map((s, i) => parseSource(s, `sources[${i}]`, c)).filter((s) => s !== null);
  const rawWords = c.list(o.words, 'words') ?? [];
  const words = rawWords.map((w, i) => parseWord(w, `words[${i}]`, c)).filter((w) => w !== null);

  requireSources(sources, words, c);
  requireUniqueIds(words, c);
  requireHintsWhereAmbiguous(words, c);

  if (c.issues.length > 0 || !targetLanguage || !learnerLanguage || !title || typeof version !== 'number') {
    throw new PackFormatError(c.issues);
  }
  return { formatVersion: PACK_FORMAT_VERSION, targetLanguage, learnerLanguage, version, title, sources, words };
}
