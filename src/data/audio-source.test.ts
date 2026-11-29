import { BUNDLED_PACKS } from './bundled-packs';
import { audioSource } from './audio-source';
import { BUNDLED_AUDIO } from './bundled-audio';

function packId(pack: { targetLanguage: string; learnerLanguage: string }): string {
  return `${pack.targetLanguage}:${pack.learnerLanguage}`;
}

describe('audioSource', () => {
  it('finds a bundled recording of every term and example sentence of every bundled pack', () => {
    for (const pack of BUNDLED_PACKS) {
      for (const word of pack.words) {
        if (word.audio !== undefined) expect(audioSource(packId(pack), word.audio)).not.toBeNull();
        if (word.exampleAudio !== undefined) expect(audioSource(packId(pack), word.exampleAudio)).not.toBeNull();
      }
    }
  });

  it('has no bundled recording that no word uses, so nothing ships in the app for nothing', () => {
    const used = new Set(
      BUNDLED_PACKS.flatMap((pack) =>
        pack.words.flatMap((word) => [word.audio, word.exampleAudio, word.exampleSlowAudio].flatMap((path) => (path ? [`${packId(pack)}/${path}`] : []))),
      ),
    );
    expect(Object.keys(BUNDLED_AUDIO).sort()).toEqual([...used].sort());
  });

  it('gives nothing for a word without a recording, an unknown path, or another pack', () => {
    const [pack] = BUNDLED_PACKS;
    const path = pack!.words[0]!.audio!;
    expect(audioSource(packId(pack!), null)).toBeNull();
    expect(audioSource(packId(pack!), 'audio/not-there.word.m4a')).toBeNull();
    expect(audioSource('de:es', path)).toBeNull();
  });
});
