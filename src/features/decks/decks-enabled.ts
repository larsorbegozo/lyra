/**
 * Whether this build has Mis mazos at all: development and the `preview` profile (`eas.json`). A production build has no
 * trace of it in the interface (docs/ARCHITECTURE.md, Mis mazos).
 */
export const decksEnabled = __DEV__ || process.env.EXPO_PUBLIC_DECKS === '1';
