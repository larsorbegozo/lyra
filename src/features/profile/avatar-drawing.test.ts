import { CONSTELLATION_AVATARS } from './constellation-avatars';
import { avatarDrawing } from './avatar-drawing';
import { LETTER_GLYPHS, NEUTRAL_GLYPH } from './letter-glyphs';

describe('avatarDrawing', () => {
  it('draws the first letter of the name', () => {
    expect(avatarDrawing('auto', 'Lars', null)).toBe(LETTER_GLYPHS.L);
    expect(avatarDrawing('auto', 'ana', null)).toBe(LETTER_GLYPHS.A);
  });

  it('ignores accents, but the Ñ is its own letter', () => {
    expect(avatarDrawing('auto', 'Álvaro', null)).toBe(LETTER_GLYPHS.A);
    expect(avatarDrawing('auto', 'Ñoño', null)).toBe(LETTER_GLYPHS['Ñ']);
    expect(avatarDrawing('auto', 'ñandú', null)).toBe(LETTER_GLYPHS['Ñ']);
    // Decomposed (an N and a combining tilde), as some keyboards type it.
    expect(avatarDrawing('auto', 'Ñoño', null)).toBe(LETTER_GLYPHS['Ñ']);
  });

  it('skips characters that have no drawing and takes the next letter', () => {
    expect(avatarDrawing('auto', '😀 3 mara', null)).toBe(LETTER_GLYPHS.M);
  });

  it('uses the part of the address before the @ when the name has no letter to draw', () => {
    expect(avatarDrawing('auto', '', 'wendy@example.com')).toBe(LETTER_GLYPHS.W);
    expect(avatarDrawing('auto', '123', 'wendy@example.com')).toBe(LETTER_GLYPHS.W);
    // The domain is never read.
    expect(avatarDrawing('auto', '', '1@zzz.com')).toBe(NEUTRAL_GLYPH);
  });

  it('prefers the name to the address', () => {
    expect(avatarDrawing('auto', 'Lars', 'wendy@example.com')).toBe(LETTER_GLYPHS.L);
  });

  it('is the neutral constellation when there is nothing to draw', () => {
    expect(avatarDrawing('auto', '', null)).toBe(NEUTRAL_GLYPH);
    expect(avatarDrawing('auto', '你好', null)).toBe(NEUTRAL_GLYPH);
  });

  it('follows the name when it changes', () => {
    expect(avatarDrawing('auto', 'Lars', null)).not.toBe(avatarDrawing('auto', 'Ana', null));
  });

  it('draws the chosen constellation whatever the name', () => {
    expect(avatarDrawing('constellation-4', 'Lars', 'lars@example.com')).toBe(CONSTELLATION_AVATARS['constellation-4']);
  });
});
