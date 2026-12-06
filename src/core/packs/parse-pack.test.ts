import { PackFormatError, parsePack } from './parse-pack';

function validPack(): Record<string, unknown> {
  return {
    formatVersion: 3,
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
    chapters: [{ id: 'basics', title: 'Lo básico', wordIds: ['w-cat', 'w-dog'] }],
    ...groupOf(['w-cat', 'w-dog']),
  };
}

/** One starter group with one part that holds exactly these word ids. */
function groupOf(wordIds: string[]) {
  return { groups: [{ id: 'all', title: 'Todo', subtitle: 'De todo', parts: [{ id: 'all.1', wordIds }] }], starterGroupIds: ['all'] };
}

/** A chapter that holds exactly these word ids, for tests that replace the words of validPack. */
const chapterOf = (wordIds: string[]) => [{ id: 'all', title: 'Todo', wordIds }];

function allIssuesOf(input: unknown): readonly string[] {
  try {
    parsePack(input);
  } catch (error) {
    if (error instanceof PackFormatError) return error.issues;
    throw error;
  }
  return [];
}

// Most tests replace a pack's words without caring how they are cut, so they look at every other problem.
const issuesOf = (input: unknown) => allIssuesOf(input).filter((issue) => !/^(chapters|groups)/.test(issue));
const groupIssuesOf = (input: unknown) => allIssuesOf(input).filter((issue) => /^(groups|starterGroupIds)/.test(issue));
const chapterIssuesOf = (input: unknown) => allIssuesOf(input).filter((issue) => issue.startsWith('chapters'));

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

  it('keeps the flag a pack names, and needs it to be text', () => {
    expect(parsePack({ ...validPack(), flag: 'us' }).flag).toBe('us');
    expect(parsePack(validPack()).flag).toBeUndefined();
    expect(issuesOf({ ...validPack(), flag: 7 })).toEqual([expect.stringContaining('flag:')]);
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
    expect(issuesOf({ ...validPack(), formatVersion: 2 })).toEqual(['formatVersion: must be 3']);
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

    it('keeps the checked word order of an example, and needs it to be one or free with an example', () => {
      const ordered = { id: 'a', term: 'a', translations: ['a'], example: 'A b c.', exampleOrder: 'one' };
      const pack = { ...validPack(), words: [ordered], chapters: chapterOf(['a']), ...groupOf(['a']) };
      expect(parsePack(pack).words[0].exampleOrder).toBe('one');
      expect(issuesOf(withWord({ ...ordered, exampleOrder: 'two' }))).toEqual(['words[0].exampleOrder: must be one of one, free']);
      expect(issuesOf(withWord({ id: 'a', term: 'a', translations: ['a'], exampleOrder: 'free' }))).toEqual([
        'words[0].exampleOrder: needs an "example" to order',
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
      pack.chapters = chapterOf(['a']);
      Object.assign(pack, groupOf(['a']));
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

describe('parsePack: chapters', () => {
  it('keeps the chapters in the pack, in teaching order, each with its words in order', () => {
    const pack = parsePack({
      ...validPack(),
      chapters: [
        { id: 'dogs', title: 'Perros', wordIds: ['w-dog'] },
        { id: 'cats', title: 'Gatos', wordIds: ['w-cat'] },
      ],
    });
    expect(pack.chapters).toEqual([
      { id: 'dogs', title: 'Perros', wordIds: ['w-dog'] },
      { id: 'cats', title: 'Gatos', wordIds: ['w-cat'] },
    ]);
  });

  it('needs at least one chapter, each with an id, a title and words', () => {
    expect(chapterIssuesOf({ ...validPack(), chapters: [] })).toContain('chapters: must be a non-empty list');
    expect(chapterIssuesOf({ ...validPack(), chapters: [{ id: '', title: ' ', wordIds: [] }] })).toEqual(
      expect.arrayContaining([
        'chapters[0].id: must be a non-empty string',
        'chapters[0].title: must be a non-empty string',
        'chapters[0].wordIds: must be a non-empty list',
      ]),
    );
  });

  it('rejects a word that is in no chapter', () => {
    expect(chapterIssuesOf({ ...validPack(), chapters: chapterOf(['w-cat']) })).toEqual([
      'chapters: word "w-dog" is in no chapter',
    ]);
  });

  it('rejects a word in two chapters, and a chapter naming a word the pack does not have', () => {
    const chapters = [
      { id: 'a', title: 'A', wordIds: ['w-cat', 'w-dog'] },
      { id: 'b', title: 'B', wordIds: ['w-cat', 'w-bird'] },
    ];
    expect(chapterIssuesOf({ ...validPack(), chapters })).toEqual([
      'chapters.b: "w-cat" is already in chapter "a"',
      'chapters.b: "w-bird" is not a word of this pack',
    ]);
  });

  it('rejects duplicate chapter ids', () => {
    const chapters = [
      { id: 'a', title: 'A', wordIds: ['w-cat'] },
      { id: 'a', title: 'B', wordIds: ['w-dog'] },
    ];
    expect(chapterIssuesOf({ ...validPack(), chapters })).toEqual(['chapters: duplicate chapter id "a"']);
  });
});

describe('parsePack: groups', () => {
  const group = (id: string, ...parts: string[][]) => ({
    id,
    title: id,
    subtitle: id,
    parts: parts.map((wordIds, index) => ({ id: `${id}.${index + 1}`, wordIds })),
  });

  it('keeps the groups, their parts in order and the starter groups', () => {
    const groups = [group('pets', ['w-dog'], ['w-cat'])];
    const pack = parsePack({ ...validPack(), groups, starterGroupIds: ['pets'] });
    expect(pack.groups).toEqual(groups);
    expect(pack.starterGroupIds).toEqual(['pets']);
  });

  it('needs every word in exactly one part of one group', () => {
    const groups = [group('a', ['w-cat']), group('b', ['w-cat', 'w-bird'])];
    expect(groupIssuesOf({ ...validPack(), groups, starterGroupIds: ['a'] })).toEqual([
      'groups.b.1: "w-cat" is already in part "a.1"',
      'groups.b.1: "w-bird" is not a word of this pack',
      'groups: word "w-dog" is in no part',
    ]);
  });

  it('rejects duplicate group ids and a starter group the pack does not have', () => {
    const groups = [group('a', ['w-cat']), group('a', ['w-dog'])];
    expect(groupIssuesOf({ ...validPack(), groups, starterGroupIds: ['missing'] })).toEqual(
      expect.arrayContaining(['groups: duplicate group id "a"', 'starterGroupIds: "missing" is not a group of this pack']),
    );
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
      chapters: chapterOf(['a', 'b']),
      ...groupOf(['a', 'b']),
    });
    expect(pack.words.map((w) => w.hint)).toEqual(['antes del mediodía', undefined]);
  });

  it('rejects a blank hint', () => {
    const words = [{ id: 'a', term: 'a', translations: ['a'], hint: ' ' }];
    expect(issuesOf({ ...validPack(), words })).toEqual(['words[0].hint: must be a non-empty string']);
  });
});
