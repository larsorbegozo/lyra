import { PackFormatError, parsePack } from './parse-pack';

function validPack(): Record<string, unknown> {
  return {
    formatVersion: 1,
    targetLanguage: 'en',
    learnerLanguage: 'es',
    version: 1,
    title: 'Starter',
    sources: [
      { kind: 'word-list', description: 'Test word list', license: 'CC0-1.0' },
      { kind: 'translation', description: 'Hand translated', license: 'CC0-1.0', attribution: 'Lyra' },
      { kind: 'example', description: 'Hand written', license: 'CC0-1.0' },
    ],
    words: [
      { id: 'w-cat', term: 'cat', translations: ['gato'], example: 'The cat sleeps.', exampleTranslation: 'El gato duerme.' },
      { id: 'w-dog', term: 'dog', translations: ['perro', 'can'] },
    ],
  };
}

function issuesOf(input: unknown): readonly string[] {
  try {
    parsePack(input);
  } catch (error) {
    if (error instanceof PackFormatError) return error.issues;
    throw error;
  }
  return [];
}

describe('parsePack', () => {
  it('accepts a valid pack and returns it typed', () => {
    const pack = parsePack(validPack());
    expect(pack.targetLanguage).toBe('en');
    expect(pack.words.map((w) => w.id)).toEqual(['w-cat', 'w-dog']);
    expect(pack.words[1].translations).toEqual(['perro', 'can']);
  });

  it('works for any language pair, not only English for Spanish speakers', () => {
    const pack = parsePack({ ...validPack(), targetLanguage: 'de', learnerLanguage: 'es-MX' });
    expect([pack.targetLanguage, pack.learnerLanguage]).toEqual(['de', 'es-MX']);
  });

  it('rejects anything that is not an object', () => {
    for (const input of [null, undefined, 'pack', 42, [], [validPack()]]) {
      expect(issuesOf(input)).toEqual(['pack: must be an object']);
    }
  });

  it('reports every problem at once, each with its path', () => {
    const issues = issuesOf({ ...validPack(), version: 0, title: '', targetLanguage: 'English' });
    expect(issues).toEqual(
      expect.arrayContaining([
        expect.stringContaining('version:'),
        expect.stringContaining('title:'),
        expect.stringContaining('targetLanguage:'),
      ]),
    );
  });

  it('rejects an unknown format version and unknown fields', () => {
    expect(issuesOf({ ...validPack(), formatVersion: 2 })).toEqual(['formatVersion: must be 1']);
    expect(issuesOf({ ...validPack(), tittle: 'typo' })).toEqual(['pack.tittle: unknown field (typo?)']);
  });

  it('rejects empty word and source lists', () => {
    expect(issuesOf({ ...validPack(), words: [] })).toEqual(['words: must be a non-empty list']);
    expect(issuesOf({ ...validPack(), sources: [] })).toEqual(
      expect.arrayContaining(['sources: must be a non-empty list']),
    );
  });

  describe('words', () => {
    function withWord(word: Record<string, unknown>): unknown {
      return { ...validPack(), words: [word] };
    }

    it('needs an id, a term and at least one translation', () => {
      expect(issuesOf(withWord({ id: '', term: ' ', translations: [] }))).toEqual([
        'words[0].id: must be a non-empty string',
        'words[0].term: must be a non-empty string',
        'words[0].translations: must be a non-empty list',
      ]);
    });

    it('rejects blank and non-text translations', () => {
      expect(issuesOf(withWord({ id: 'a', term: 'a', translations: ['ok', '', 3] }))).toEqual([
        'words[0].translations[1]: must be a non-empty string',
        'words[0].translations[2]: must be a non-empty string',
      ]);
    });

    it('rejects an example translation without an example', () => {
      expect(issuesOf(withWord({ id: 'a', term: 'a', translations: ['a'], exampleTranslation: 'x' }))).toEqual([
        'words[0].exampleTranslation: needs an "example" to translate',
      ]);
    });

    it('rejects an example recording without an example', () => {
      expect(issuesOf(withWord({ id: 'a', term: 'a', translations: ['a'], exampleAudio: 'audio/a.sentence.m4a' }))).toEqual([
        'words[0].exampleAudio: needs an "example" to record',
        'sources: needs a "audio" source with its license',
      ]);
    });

    it('needs an audio source when only example recordings are used, and keeps the path', () => {
      const pack = validPack();
      pack.words = [{ id: 'a', term: 'a', translations: ['a'], example: 'A.', exampleAudio: 'audio/a.sentence.m4a' }];
      expect(issuesOf(pack)).toContain('sources: needs a "audio" source with its license');
      pack.sources = [
        ...(pack.sources as unknown[]),
        { kind: 'example', description: 'Sentences from a corpus', license: 'CC0-1.0' },
        { kind: 'audio', description: 'Synthesized', license: 'CC0-1.0' },
      ];
      expect(parsePack(pack).words[0]?.exampleAudio).toBe('audio/a.sentence.m4a');
    });

    it('rejects an example recording path that leaves the pack', () => {
      expect(
        issuesOf(withWord({ id: 'a', term: 'a', translations: ['a'], example: 'A.', exampleAudio: '../a.m4a' })),
      ).toEqual(expect.arrayContaining(['words[0].exampleAudio: must be a relative path inside the pack']));
    });

    it('rejects duplicate word ids', () => {
      const pack = { ...validPack(), words: [
        { id: 'same', term: 'a', translations: ['a'] },
        { id: 'same', term: 'b', translations: ['b'] },
      ] };
      expect(issuesOf(pack)).toEqual(['words: duplicate word id "same"']);
    });

    it.each(['/etc/passwd', '../secret.mp3', 'a/../../b.mp3', 'https://example.com/a.mp3', 'C:\\a.mp3', 'a\\b.mp3'])(
      'rejects the asset path %s that leaves the pack',
      (path) => {
        expect(issuesOf(withWord({ id: 'a', term: 'a', translations: ['a'], audio: path }))).toEqual(
          expect.arrayContaining(['words[0].audio: must be a relative path inside the pack']),
        );
      },
    );
  });

  describe('sources and licenses', () => {
    it('needs a word-list and a translation source', () => {
      expect(issuesOf({ ...validPack(), sources: [{ kind: 'audio', description: 'x', license: 'CC0-1.0' }] })).toEqual(
        expect.arrayContaining([
          'sources: needs a "word-list" source with its license',
          'sources: needs a "translation" source with its license',
        ]),
      );
    });

    it('needs an example, audio or image source once a word has an example, audio or an image', () => {
      const pack = validPack();
      pack.sources = (pack.sources as { kind: string }[]).filter((source) => source.kind !== 'example');
      pack.words = [{ id: 'a', term: 'a', translations: ['a'], example: 'A.', audio: 'audio/a.mp3', image: 'img/a.png' }];
      expect(issuesOf(pack)).toEqual([
        'sources: needs a "example" source with its license',
        'sources: needs a "audio" source with its license',
        'sources: needs a "image" source with its license',
      ]);
      pack.sources = [
        ...(pack.sources as unknown[]),
        { kind: 'example', description: 'Sentences from a corpus', license: 'CC0-1.0' },
        { kind: 'audio', description: 'Recorded by us', license: 'CC0-1.0' },
        { kind: 'image', description: 'Drawn by us', license: 'CC0-1.0' },
      ];
      expect(issuesOf(pack)).toEqual([]);
    });

    it('rejects a source with no license or an unknown kind', () => {
      const pack = validPack();
      pack.sources = [
        { kind: 'word-list', description: 'x', license: '' },
        { kind: 'poem', description: 'x', license: 'CC0-1.0' },
      ];
      expect(issuesOf(pack)).toEqual(
        expect.arrayContaining([
          'sources[0].license: must be a non-empty string',
          'sources[1].kind: must be one of word-list, translation, example, audio, image',
        ]),
      );
    });
  });
});

describe('parsePack: hints', () => {
  it('accepts a hint, and accepts words that clash without one (a game decides whether a hint is needed)', () => {
    const pack = parsePack({
      ...validPack(),
      words: [
        { id: 'a', term: 'morning', translations: ['mañana'], hint: 'antes del mediodía' },
        { id: 'b', term: 'tomorrow', translations: ['mañana'] },
      ],
    });
    expect(pack.words.map((w) => w.hint)).toEqual(['antes del mediodía', undefined]);
  });

  it('rejects a blank hint', () => {
    const words = [{ id: 'a', term: 'a', translations: ['a'], hint: ' ' }];
    expect(issuesOf({ ...validPack(), words })).toEqual(['words[0].hint: must be a non-empty string']);
  });
});
