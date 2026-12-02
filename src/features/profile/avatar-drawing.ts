import type { AvatarKey } from '@/data/settings-repository';

import { CONSTELLATION_AVATARS } from './constellation-avatars';
import { LETTER_GLYPHS, NEUTRAL_GLYPH } from './letter-glyphs';
import type { StarDrawing } from './letter-glyphs';

/** The part of an address before the `@`. */
const localPart = (email: string | null): string => (email ?? '').split('@')[0] ?? '';

/**
 * The first letter of the text that has a drawing. Case and accents are ignored (Á is A), and the Ñ is its own letter.
 * A character with no drawing (a digit, an emoji, a letter of a script not drawn yet) is skipped.
 */
function firstDrawnLetter(text: string): StarDrawing | null {
  for (const character of text.normalize('NFC')) {
    const upper = character.toUpperCase();
    const own = LETTER_GLYPHS[upper];
    if (own) return own;
    const base = upper.normalize('NFD')[0] ?? '';
    const plain = LETTER_GLYPHS[base];
    if (plain) return plain;
  }
  return null;
}

/**
 * What an avatar shows (design/DESIGN.md §14 Profile, Avatars). A chosen constellation, or the automatic one: the first
 * letter of the name, then of the signed-in address, then a plain constellation. The address is read here and goes
 * nowhere else.
 */
export function avatarDrawing(choice: AvatarKey, name: string, email: string | null): StarDrawing {
  if (choice !== 'auto') return CONSTELLATION_AVATARS[choice];
  return firstDrawnLetter(name) ?? firstDrawnLetter(localPart(email)) ?? NEUTRAL_GLYPH;
}
