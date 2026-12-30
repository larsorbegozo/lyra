# Licenses of everything Lyra ships

The one place to look up where a dataset, recording or asset came from and what its license requires. The in-app credits
screen (`design/DESIGN.md` §14, Profile) shows these attributions, so every entry keeps its required attribution text.
The rules behind it are in `CLAUDE.md` (Content).

**Rules in short:** nothing under CC BY-NC (or any license that forbids commercial use) ships, because the app may be sold.
Nothing with an unknown license ships. Anki decks are never a content source (see "Not used" below). Add the entry here in
the same pull request that adds the data.

## Word pack `en-es` (English for Spanish speakers)

The same records live in the pack's metadata (`content/packs/en-es/pack.meta.json`, built into `pack.json` by
`npm run build:pack`); if they ever differ, the pack metadata is what the app reads, so fix this file to match.

| What | Source | License | Attribution to show |
| --- | --- | --- | --- |
| Headwords and frequency order | New General Service List 1.2 (`content/ngsl/`), https://www.newgeneralservicelist.com | CC BY-SA 4.0 | Browne, C., Culligan, B., & Phillips, J. New General Service List. Licensed under CC BY-SA 4.0. |
| Spanish meanings, hints and definitions | Written for Lyra, drafted with Claude (Anthropic); review status in `content/packs/en-es/REVIEW.md` | CC BY-SA 4.0 | The Lyra authors |
| English example sentences | Tatoeba CC0 export, https://tatoeba.org/en/downloads (sentence ids in `content/packs/en-es/examples.txt`) | CC0-1.0 | None required; credited as "Tatoeba contributors" |
| Spanish translations of the examples | Drafted with Claude (Anthropic) | CC BY-SA 4.0 | The Lyra authors |
| 229 example sentences (source id `lyra`) | Written for Lyra with Claude (Anthropic) | CC BY-SA 4.0 | The Lyra authors |
| Recordings of every term and example | Kokoro v1.0 text-to-speech (voice `af_heart`), generated locally by `content/scripts/generate-audio.py` | Apache-2.0 | Kokoro by hexgrad (Apache-2.0 weights); kokoro-onnx by thewh1teagle (MIT) |

Share-alike: the NGSL list is CC BY-SA 4.0, so the packs built from it are released under the same license
(`content/ngsl/README.md`).

## Other assets

| What | Where | License |
| --- | --- | --- |
| Fonts Bricolage Grotesque and Figtree | `assets/fonts/` | SIL Open Font License (the `*-OFL.txt` files next to them) |
| Interface icons | `assets/icons/LICENSE.md` | Drawn for Lyra, no third-party artwork |
| Pixel art of Palabras | `assets/words/` | Made by Lars for Lyra (13 December 2026) with ChatGPT (OpenAI) image generation and pixel-grid drawing; no third-party artwork |
| Mascot (when the art exists) | `assets/mascot/LICENSE.md` | Ownership note by Lars |
| Font Nunito Bold (pixel-art Inicio and games) | `assets/fonts/Nunito-Bold.ttf`, https://github.com/googlefonts/nunito | SIL Open Font License (`Nunito-OFL.txt`) |
| Pixel art of Inicio | `assets/home/` | Made by Lars for Lyra (13 December 2026): scenery with ChatGPT (OpenAI) image generation, the other pieces drawn on a pixel grid; no third-party artwork |
| Pixel art of the sign-in screens | `assets/auth/` | Provided by Lars for Lyra (13 December 2026); no third-party artwork |
| Pixel art of the onboarding | `assets/onboarding/` | Made by Lars for Lyra (19 December 2026) with ChatGPT (OpenAI) image generation, his `Lyra-Onboarding-Expo` pack; no third-party artwork |
| Font Jersey 10 (onboarding) | `assets/fonts/Jersey10-Regular.ttf`, https://github.com/scfried/soft-type-jersey | SIL Open Font License (`Jersey10-OFL.txt`) |
| Pixel art of Perfil | `assets/profile/` | Made by Lars for Lyra (13 December 2026) with ChatGPT (OpenAI) image generation and pixel-grid drawing; no third-party artwork |
| Streak flames by milestone | `assets/streak/` | Made by Lars for Lyra (14 December 2026) with ChatGPT (OpenAI) image generation, scaled up for Lyra; no third-party artwork |
| Pixel art of the games | `assets/games/` | Made by Lars for Lyra (13 December 2026) with ChatGPT (OpenAI) image generation and pixel-grid drawing; no third-party artwork |
| Pixel icons of the word page (book, check, X) | `assets/words/detail/` | From the pixel art of the games, made by Lars for Lyra (13 December 2026); no third-party artwork |
| Pixel art of Logros | `assets/achievements/` | Made by Lars for Lyra (13 December 2026); no third-party artwork |
| Pixel-art animations (`Lyra-Motion-V1` and its taller forest, `Lyra-Motion-V1-Forest`) | `assets/motion/` | Provided by Lars for Lyra (13 December 2026); the floor shadow of the jumping pose removed for Lyra. `lyra-curious` is from Lars's `Lyra-Contrarreloj` pack (15 December 2026), as are `lyra-contrarreloj-happy` and `lyra-contrarreloj-celebrating`, each still being its first frame |
| Pixel art of Misiones | `assets/quests/` | Provided by Lars for Lyra (13 December 2026), part of the Misiones motion pack; no third-party artwork |
| Session intro scenes and icons | `assets/session-intro/` | Made by Lars for Lyra (15 December 2026) (the review's scene and red book too, from `Lyra-Repasos-Magia`, and Contrarreloj's from `Lyra-Contrarreloj-Animado`) with ChatGPT (OpenAI) image generation and pixel-grid drawing; the stills are each video's first frame and the icons' WebP files are cut from his sprite sheets; no third-party artwork |
| Background videos and their stills | `assets/video/` | Provided by Lars for Lyra (13 December 2026), made from the pixel art of Inicio (header, map) and the games. The forest and summit scenes of the map were made by Lars with ChatGPT (OpenAI) image generation and pixel-grid drawing and rendered from their animation files; no third-party artwork |

## Sources we allow, and how

- **Headwords:** an open frequency list. Words are cross-checked against it and the final selection, topics, grouping and
  order are ours.
- **Meanings:** Wiktionary-derived data (CC BY-SA), or written for Lyra.
- **Examples:** Tatoeba CC0 first. CC BY 2.0 FR sentences only when no good CC0 one exists; each sentence then records its
  author and the author is shown in the credits.
- **Other languages when they come:** JMdict, CC-CEDICT, where the language needs them, each recorded here first.

## Not used, and why

- **Anki shared decks.** A deck may at most be read for its bare headwords, and only when this file records which deck and
  its terms. Nothing else is ever copied: translations, examples, audio, images, mnemonics, tags, ordering, groupings.
- **"3k Palabras Esenciales en Inglés"** (AnkiWeb, https://ankiweb.net/shared/info/992043346, checked 25 November 2026):
  a clone of "4000 Essential English Words", a commercial book series. It states no license and its word selection comes
  from the book, so it is not used at all, not even for headwords.
- **Users' own `.apkg` files:** a future feature. The learner brings the content, it stays on their device and Lyra never
  redistributes it.
