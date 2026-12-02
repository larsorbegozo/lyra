import { CONSTELLATION_AVATARS } from './constellation-avatars';
import { avatarLook } from './avatar-drawing';
import { LETTER_GLYPHS, NEUTRAL_GLYPH } from './letter-glyphs';

describe('avatarDrawing', () => {
  it('draws the first letter of the name', () => {
    expect(avatarLook('auto', 'Lars', null, null)).toBe(LETTER_GLYPHS.L);
    expect(avatarLook('auto', 'ana', null, null)).toBe(LETTER_GLYPHS.A);
  });

  it('ignores accents, but the Ñ is its own letter', () => {
    expect(avatarLook('auto', 'Álvaro', null, null)).toBe(LETTER_GLYPHS.A);
    expect(avatarLook('auto', 'Ñoño', null, null)).toBe(LETTER_GLYPHS['Ñ']);
    expect(avatarLook('auto', 'ñandú', null, null)).toBe(LETTER_GLYPHS['Ñ']);
    // Decomposed (an N and a combining tilde), as some keyboards type it.
    expect(avatarLook('auto', 'Ñoño', null, null)).toBe(LETTER_GLYPHS['Ñ']);
  });

  it('skips characters that have no drawing and takes the next letter', () => {
    expect(avatarLook('auto', '😀 3 mara', null, null)).toBe(LETTER_GLYPHS.M);
  });

  it('uses the part of the address before the @ when the name has no letter to draw', () => {
    expect(avatarLook('auto', '', 'wendy@example.com', null)).toBe(LETTER_GLYPHS.W);
    expect(avatarLook('auto', '123', 'wendy@example.com', null)).toBe(LETTER_GLYPHS.W);
    // The domain is never read.
    expect(avatarLook('auto', '', '1@zzz.com', null)).toBe(NEUTRAL_GLYPH);
  });

  it('prefers the name to the address', () => {
    expect(avatarLook('auto', 'Lars', 'wendy@example.com', null)).toBe(LETTER_GLYPHS.L);
  });

  it('is the neutral constellation when there is nothing to draw', () => {
    expect(avatarLook('auto', '', null, null)).toBe(NEUTRAL_GLYPH);
    expect(avatarLook('auto', '你好', null, null)).toBe(NEUTRAL_GLYPH);
  });

  it('follows the name when it changes', () => {
    expect(avatarLook('auto', 'Lars', null, null)).not.toBe(avatarLook('auto', 'Ana', null, null));
  });

  it('shows the photo when it is the choice and there is one', () => {
    expect(avatarLook('photo', 'Lars', null, 'AAAA')).toEqual({ photo: 'AAAA' });
  });

  it('falls back to the initial while the photo is not on this phone', () => {
    expect(avatarLook('photo', 'Lars', null, null)).toBe(LETTER_GLYPHS.L);
  });

  it('keeps the photo out of sight while another avatar is chosen', () => {
    expect(avatarLook('auto', 'Lars', null, 'AAAA')).toBe(LETTER_GLYPHS.L);
  });

  it('draws the chosen constellation whatever the name', () => {
    expect(avatarLook('constellation-4', 'Lars', 'lars@example.com', null)).toBe(CONSTELLATION_AVATARS['constellation-4']);
  });
});
