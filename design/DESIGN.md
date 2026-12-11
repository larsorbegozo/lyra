# Lyra design

Decided in the design session of 24 November 2026 (phase 4). This file is the visual, motion and feel spec for the whole
app. Code follows it; when code and this file disagree, the code is wrong or this file is updated first, in the same pull
request.

**Rules marked 🔒 must not be broken unless Lars says so in writing (a pull request or chat message that names the rule).**
Everything else is the default: change it here, with a reason, before building something different.

## 1. What Lyra feels like

Anki's engine wearing Drops' clothes. FSRS decides what you study and when; games decide how it feels. The screens around
the games are calm and premium; the games and the moments of progress are vivid, springy and alive.

- **Audience:** 16–35, beginners to lower-intermediate. Minimum age 13. The tone is mature: playful, never childish.
- **Identity:** a night sky. Lyra is a constellation, and so is your vocabulary: every word is a star that brightens as you
  learn it and fades when it needs review. The mascot is Lyra, a dog with a starry coat.
- **Look:** a calm base (warm paper in light, deep indigo night in dark) with vivid color concentrated where something
  happens: the next action, a game, progress, feedback.
- **Type-led:** words are the hero, set big in a characterful display face. Images are optional pack data that some games
  use later; no screen depends on a word having a picture.

### Principles (🔒)

1. **Learning first.** Nothing visual may misrepresent learning state. A star's brightness, a label or a percentage always
   comes from FSRS-derived data, and goes down when the learner forgets.
2. **One thing at a time.** A study screen has one task and one obvious action. Anything that neither informs nor helps is
   removed.
3. **Feedback you can feel, never only color.** Every answer gets immediate feedback through shape and icon as well as
   color, plus sound and haptics where they help.
4. **Touch is always 60 fps.** Anything the learner touches runs at 60 fps on the Galaxy A22 5G (see §6).
5. **Built from shared pieces.** Screens use only the tokens in `src/ui/theme` and components in `src/ui`. A new pattern is
   designed here first.
6. **Light and dark, both designed**, following the system, with a manual override in settings.
7. **No guilt, no dark patterns.** No guilt-trip copy, fake countdowns, confirm-shaming, or purchase prompts inside a session.
8. **Language-neutral.** Layouts survive text 30% longer than the Spanish, right-to-left scripts and the largest system font.
   No design assumes the target, learner's or interface language.

## 2. Color

### Brand palette: "Indigo night"

One brand color (indigo) for actions and identity, one star color (gold) for learning moments, neutrals for everything
else. Category colors identify packs. Semantic colors are reserved for answers and never used as decoration.

### Semantic tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `background` | `#FAF8F3` | `#121027` | Screen background |
| `surface` | `#FFFFFF` | `#1C1A36` | Cards, sheets, answer tiles |
| `surfaceRaised` | `#FFFFFF` | `#24224A` | `surface` one step lighter in dark mode (the `elevation2` surface); same as `surface` in light |
| `surfaceSunken` | `#F2EFE7` | `#0C0B1C` | Wells, tracks of progress bars, inputs |
| `border` | `#E4E0D6` | `#2E2B4D` | Hairlines, tile outlines in dark mode |
| `text` | `#17152B` | `#F2F0FA` | Primary text |
| `textMuted` | `#5E5B73` | `#A8A4C4` | Secondary text, captions |
| `textDisabled` | `#A3A0B3` | `#5D5A7A` | Disabled labels (rare, see components) |
| `primary` | `#5B4BE8` | `#6C5DFA` | Main action, active tab icon, focus ring, borders (fills and non-text) |
| `primaryText` | `#5B4BE8` | `#9185FF` | Text and icons in the brand color on `background`, `surface` and `primarySoft` (links, active tab label, "Aprendiendo") |
| `primaryPressed` | `#4A3BD1` | `#5D4EE6` | Pressed main action |
| `primarySoft` | `#ECEAFD` | `#2A2558` | Selected state, soft highlight |
| `onPrimary` | `#FFFFFF` | `#FFFFFF` | Text and icons on `primary` |
| `star` | `#F5B83D` | `#FFD06B` | Stars, mastered words, celebration. Fills and icons only, never small text on light |
| `starText` | `#8A5A00` | `#FFD06B` | Text that must read as "star" (e.g. "Dominada") |
| `correct` | `#0F7A52` | `#3CCB8C` | Correct answer: icon, border, text |
| `correctSoft` | `#E3F5EC` | `#0F3326` | Correct answer: background |
| `wrong` | `#C42B33` | `#FF6B70` | Wrong answer: icon, border, text |
| `wrongSoft` | `#FCE8E8` | `#3A1619` | Wrong answer: background |
| `hint` | `#9E5A00` | `#FFB547` | Hint used: icon, text |
| `hintSoft` | `#FFF1D6` | `#3A2A0C` | Hint used: background |
| `scrim` | `#17152B` at 48% | `#000000` at 60% | Behind sheets and dialogs |
| `sky` | `#1C1A3A` | `#0A0918` | Background of the night screens (the sky is always night, also in light mode) |
| `horizon` | `#1C1A3A` 66%, `#2C2566` 73%, `#2C2566` 81%, `#8D83D8` 86.5%, `#FAF8F3` 91.5%, `#FAF8F3` 100% (6 December 2026: the dark violet holds down to the Aprender card and the page is plain by the middle of it) | `#0A0918` 66%, `#1B1648` 74%, `#3D2F94` 83%, `#2A2268` 91%, `#121027` 100% | Stops of Home's horizon (§2, Home's horizon), from the top: `sky` through violet into `background` |
| `starlight` | `#F5F3FF` | `#EDEBFF` | Background stars and the lines between a constellation's stars, drawn on `sky` |
| `starNew` | `#8E8AB8` | `#8E8AB8` | Star of a Nueva word (outline), drawn on `sky` |
| `starLearning` | `#B7A9FF` | `#B7A9FF` | Star of an Aprendiendo word, drawn on `sky` |
| `starFamiliar` | `#8FD8FF` | `#8FD8FF` | Star of a Familiar word, drawn on `sky` (Dominada uses `star`) |
| `familiarText` | `#1A6E9A` | `#8FD8FF` | Text and icons that must read as "Familiar" (the `StateBadge`) |

🔒 **Contrast:** body text and icons at least 4.5:1 against their background, large text (24sp+, or 19sp bold) and non-text
UI at least 3:1, in both themes. `src/ui/theme` has a test (`contrast.test.ts`) that checks every text/background pair it declares in `contrastPairs`;
add a pair there when a component starts using a new combination.

*Corrections made when the test first ran (24 November 2026):* in light mode `correct`, `wrong` and `hint` were below 4.5:1
on their soft backgrounds (4.0, 3.9, 3.6) and are now `#0F7A52`, `#C42B33` and `#9E5A00`. In dark mode no single indigo
could be both a filled button under white text and readable brand-colored text, so `primary` moved to `#6C5DFA` (white on it
is 4.6:1) and the new `primaryText` (`#9185FF`) carries brand-colored text. `textDisabled` is exempt (disabled controls),
and `star` on light surfaces is decorative: it appears on the night `sky`, or next to a label in `starText`.

🔒 **Semantic colors are reserved.** `correct`, `wrong` and `hint` appear only for answer feedback and learning state, never
as decoration, category or brand color. Red never means anything except "wrong".

### Category colors

Packs and categories pick one key from this fixed list in their data (`color: "teal"`); the app maps the key to values.
A pack never stores a hex value. Each key has a vivid fill (cards, constellation tint), a soft fill and readable text.

| Key | Fill light / dark | Soft light / dark | Text light / dark |
| --- | --- | --- | --- |
| `coral` | `#F2603F` / `#FF7A5C` | `#FDE9E3` / `#3A1A12` | `#A8321A` / `#FFB09C` |
| `amber` | `#F5A524` / `#FFB547` | `#FEF2DC` / `#3A2A0C` | `#8A5300` / `#FFD08A` |
| `lime` | `#7CB342` / `#9CCC65` | `#EEF6E3` / `#1F2E10` | `#3F6B12` / `#C5E3A0` |
| `teal` | `#14B8A6` / `#2DD4BF` | `#DDF6F2` / `#0D2F2B` | `#0B6E63` / `#99EBDD` |
| `sky` | `#3B9BF5` / `#5AAEFF` | `#E2F0FE` / `#0F2440` | `#1A5FA8` / `#A8D2FF` |
| `violet` | `#8B5CF6` / `#A584FF` | `#EFE8FE` / `#251A47` | `#5B2DC2` / `#CDBBFF` |
| `magenta` | `#E0459B` / `#F06BB4` | `#FCE6F2` / `#3D1029` | `#A11F69` / `#F9B3DA` |
| `cocoa` | `#A0785A` / `#C29B7C` | `#F3ECE6` / `#2E2219` | `#6B4A31` / `#E2C8B3` |

Category color tints a pack's card, its constellation and the game background accent during a session of that pack. It
never replaces `primary` on buttons and never carries meaning on its own (the pack name is always shown).

**Tile tones** (icon tiles in Perfil, the group screen, and the end of a blob gradient): each key also has a `tile` fill, paler than the vivid one,
carrying `onTile` (`#17152B` in both modes) at 7.7:1 or more. `contrast.test.ts` checks each pair.

| Key | `tile` light / dark |
| --- | --- |
| `coral` | `#F79A80` / `#FF8A6E` |
| `amber` | `#F8CB72` / `#FFC266` |
| `lime` | `#B4D88A` / `#AED684` |
| `teal` | `#7FD9CC` / `#5EE0CB` |
| `sky` | `#9CCBF9` / `#7DBEFF` |
| `violet` | `#C7B6FB` / `#B39BFF` |
| `magenta` | `#F2A6CC` / `#F48CC4` |
| `cocoa` | `#CDB39E` / `#C9A78B` |

**Blob gradient** (the blob on a card of Palabras, §14 Learn; Lars, 8 December 2026): a linear gradient from the key's
vivid `fill` at the top left to its `tile` tone at the bottom right, no new values. The icon on it is `onBlob` (white in
both modes); it is decoration hidden from screen readers, and the card's name carries the meaning, so no contrast pair
is declared for it.

### Night screens (decided with Lars, 27 November 2026)

The screens where the learner's sky is the point are **night screens**: the three screens of the session results
(§14) and the full-screen sky of a part (§9) (and Constelación, until the language sky was taken out on 2 December 2026; Home until 30 November 2026, when
it took the horizon below). On them the whole screen is the sky, in light mode too, instead of
a sky card on paper:

- The screen renders with the **dark palette whatever the theme** (a theme scope around the screen), on `sky` instead of
  `background`, with light status bar content while it is the screen in view (`NightScreen` in `src/ui`). Cards, rows and
  buttons on it are the dark palette's, opaque; the contrast test checks the dark palette's text on `sky` too.
- A **star field** covers the screen behind the content: up to 80 `starlight` points of three sizes at 15–50% opacity, at
  places seeded per screen so they never move between visits. It stays put while the content scrolls. In this first version
  it is a still image (no twinkle), so the constellation's pulse stays the screen's one ambient animation (§6).
- The **constellation has no card**: no fill, no corners, no border. It is drawn straight onto the screen's sky, with a soft
  glow behind it (12% at its middle, fading into the sky at its edges), so it reads as the brightest part of the sky
  rather than a box. The glow takes its pack's category color once packs carry one; until then it is `primary`. Its tap
  area and aspect ratio stay as they are (§9).
- Every other screen (games, Palabras, Ajustes, Cuenta) keeps following the theme. Leaving a night screen for a game is the
  usual screen transition; in light mode it goes from night to paper, so that transition is checked on the phone.
- Words on a night screen are content in `text` and `textMuted` of the dark palette; nothing on it uses the light palette.
- **Built 27 November 2026:** Home (a night screen until the horizon), Constelación (removed 2 December 2026) and the session results. The results
  are a phase of the study screen, which is paper in light mode, so when the streak or missions screen appears its night
  sky fades in over it (`duration.base`, an opacity fade that reduce motion keeps).

### Home's horizon (30 November 2026)

Home is not a night screen: only its top is night. A **night band** sits behind the header and Lyra (the constellation until
3 December 2026), and the rest of the screen is the theme's page. Lars chose the sketches "L3 Horizonte" for light mode and "D1 Aurora" for dark
mode (the same day; both built).

- The band **scrolls with the content** (decided by Lars): it is the top of the page, not a fixed backdrop. It is measured
  from its content, so it grows with large text: what is on it ends at the second `horizon` stop (73% light, 74% dark), and
  the rest of the band is the way into the page.
- Its lower edge is **not a line**: the band is drawn from the `horizon` stops as an ellipse centered at the top (a half
  width of two and a half screens, a height of the band's), so the change reads as a soft curved horizon. The curve is
  gentle so the light does not reach the words at the sides. One Skia canvas, dithered, with a few stars in the dark part
  only.
  - **Light:** night, indigo, violet, lavender, paper.
  - **Dark, "Aurora":** night, then a violet glow that lights up just before the Aprender card, then it fades into the
    dark `background`.
- Everything in the band (header, chips, brand, Lyra and her line) uses the dark palette. The status bar content is light;
  in light mode it turns dark once the band has scrolled out from under it. The pulse of the Aprender card (§14 Home) is
  the screen's ambient animation.
- Everything under it (the Aprender card in its three states, the goal line, the tiles, what else Home shows) uses the
  **theme's palette** on `background`, with no star field. Light: `surface` cards, the plain tiles with `elevation1`, the
  lit card `primary` with its glow and pulse, the calm card `surface` with a 1dp `border`, the out card `surfaceSunken`.
  Dark: the same cards in the dark palette. The card's rules (§14 Home) do not change.
- The Aprender card starts about 70dp under Lyra, on the lavender end of the light gradient and on
  the violet of the dark one. Its glow and its white words set it apart there. In dark mode its edge against that violet is
  soft (`primary` on the glow is about 2.3 to 3:1), so the lit card relies on its fill, glow, pulse and white words, which
  are checked on the phone.
- The tab bar follows the theme (§13).
- Leaving Home for a session is a change within the theme's page; only the band scrolls away with Home.

### Dark mode

Dark is designed, not inverted. Surfaces separate by tone and a 1dp `border`, not by shadow. Saturated fills are lifted
(see the dark column) so they don't vibrate on the dark background. Images and the mascot get no filter.

## 3. Typography

| Role | Family | Bundled weights |
| --- | --- | --- |
| Display: headings, the word on a game card, big numbers | **Bricolage Grotesque** | 700 |
| UI: everything else | **Figtree** | 400, 600, 700 |

Both are SIL Open Font License; the TTF files and their `OFL.txt` live in `assets/fonts/` and load with `expo-font`
(already installed; `useFonts` in the root layout keeps the splash screen up until they are ready). Bricolage is the default
optical-size cut (`BricolageGrotesque-Bold.ttf`), Figtree the static Regular, SemiBold and Bold files. 🔒 Only these four font files ship; another family or weight is a change to this file.

### Scale

Sizes are sp and scale with the system font size (🔒 never `allowFontScaling={false}`).

| Token | Family / weight | Size / line height | Use |
| --- | --- | --- | --- |
| `giantNumber` | Bricolage 700 | 128 / 140 | The gain on the session summary (§14), follows the system font up to 1.2× |
| `heroNumber` | Bricolage 700 | 40 / 44 | The count on Home's Aprender card (§14 Home), tabular figures |
| `wordHero` | Bricolage 700 | 48 / 54 | The word being studied on a game card |
| `display` | Bricolage 700 | 34 / 40 | Results headline, onboarding titles, big stats |
| `title` | Bricolage 700 | 24 / 30 | Screen titles, pack names |
| `heading` | Figtree 700 | 20 / 26 | Section headings, card titles |
| `body` | Figtree 400 | 16 / 24 | Body text, example sentences |
| `bodyStrong` | Figtree 600 | 16 / 24 | Answer tiles, emphasized body |
| `label` | Figtree 600 | 14 / 20 | Buttons, chips |
| `caption` | Figtree 400 | 12 / 16 | Metadata. 12sp is the smallest text in the app |
| `tabLabel` | Figtree 600 | 12 / 16 | Tab bar labels only (§13) |

- **Long words never truncate.** `wordHero` shrinks step by step down to 28sp, then wraps (hyphenation off: a word is
  broken only where the language allows). Answer tiles wrap to 3 lines; while the text needs more, or a word is wider
  than the tile and would be split, it steps down from `bodyStrong` to `body` and then `label`. A tile's side padding is
  `space.s2` and the gap to its icon slots `space.s1`, so two tiles in a row still hold a long word (changed 26 November
  2026: with the wider padding "preocupación" split at normal text size). A word still wider than the tile at
  `label` makes that tile alone follow the system font size less: up to 1.6, then 1.35, 1.15 and finally 1 (no scaling; added 10 December 2026, "responsabilidad" still split at 1.15 at the largest text size), stopping at the first
  that keeps the word whole (decided by Lars, 26 November 2026). A screen title with a word still wider than the screen
  at its smallest size does the same, with the same steps (decided by Lars, 29 November 2026). Every other text follows
  the system font size fully, except the tab labels (§13).
- **Numbers** use tabular figures where they count or change (timers, scores, stats).
- **Other scripts:** Bricolage and Figtree cover Latin and extended Latin. When a pack's target or learner's language uses
  another script, that text uses the system font for the script (font chosen from the language data, never from a
  hardcoded language). The scale stays the same.
- Case: sentence case everywhere. No all-caps text (it hurts reading and breaks in some languages).

## 4. Space, shape, elevation

### Spacing (dp)

`space`: `0, 4, 8, 12, 16, 20, 24, 32, 40, 48, 64` (tokens `s0` … `s10`). Screen side gutter `20`. Gap between related
items `8–12`, between groups `24–32`. Nothing uses a value outside the scale.

### Shape

| Token | dp | Use |
| --- | --- | --- |
| `radiusSm` | 8 | Chips, small badges, inputs |
| `radiusMd` | 12 | List rows in grouped lists, small tiles |
| `radiusLg` | 16 | Answer tiles, word cards in lists |
| `radiusXl` | 24 | Cards, bottom sheets (top corners), the game card |
| `radiusPill` | 999 | Buttons, progress bars, segmented controls |

| Size token | dp | Use |
| --- | --- | --- |
| `touchMin` | 48 | 🔒 Minimum touch target in both directions, everything tappable |
| `buttonHeight` | 56 | Primary and secondary buttons |
| `buttonHeightCompact` | 48 | Ghost and inline buttons |
| `answerTileMinHeight` | 64 | Answer tiles in games |
| `listRowMin` | 56 | List rows (word list) |
| `tabBarHeight` | 64 | Bottom tab bar, plus the system inset |
| `progressBarHeight` | 8 | Track of `ProgressBar` |
| `iconSm` / `iconMd` / `iconLg` | 20 / 24 / 32 | Icons |
| `iconBadge` | 12 | A mark on another icon's corner (a "Pronto" tab's lock) |

### Elevation ("soft rounded + subtle depth")

| Token | Light | Dark |
| --- | --- | --- |
| `elevation0` | none | none |
| `elevation1` | shadow y 2, blur 8, `text` at 6% | none, `border` 1dp |
| `elevation2` | shadow y 6, blur 20, `text` at 10% | `surfaceRaised` (`#24224A`), `border` 1dp |

Cards and answer tiles sit at `elevation1`; sheets and the focused game card at `elevation2`. Nothing goes higher. When
pressed, an element drops one level and scales to 0.97 (the press-down).

## 5. Iconography and imagery

- **Duotone icons:** a 2dp rounded-cap line in the main color over a soft fill shape in the same hue at ~25% (or the
  category soft color). The active tab uses the filled version in `primary`. One consistent set, 24dp grid, drawn or
  adapted by us, stored as SVG and rendered with Skia (§12). Every source icon's license is recorded.
- **Group icons** (the cards of Palabras, §14 Learn; decided with Lars, 1 December 2026): a separate set from the duotone
  one. Solid, heavy, rounded shapes in a single color on a 48dp grid, drawn by us and rendered with Skia. One per topic,
  chosen by the topic's data, so every language pair shares them. No letters or punctuation inside one (they would belong
  to a language), and never a four-pointed star, a key or a flame, which already mean something.
- **App icon** (Lars, 6 December 2026; it replaced the star he chose on 30 November): his drawing of Lyra's head, ears up
  and star-patterned, on violet `#6F5CFF`. `icon.png` is that image flat (no alpha); Android gets it as the adaptive
  foreground, padded to the safe zone, over a plain `#6F5CFF` background (`iconViolet`). Still the old star until redrawn
  from the new art: the themed (monochrome) icon and the web favicon. `draw-images.mjs` still draws the old icon set, so
  it must not be run before it is updated. The splash shows no image of its own (§14, Start-up).
- 🔒 **Icon-only controls carry an accessibility label.** An icon next to text is decorative and hidden from screen readers.
- **Word images** are optional pack data (`image` on a word, with its source and license). Image games draw only from words
  that have one. When images arrive, they follow one illustration style per pack, on a soft category-colored backdrop.
- Learning state icons (used everywhere a state is shown, always next to the label, never alone), the same shapes as the
  state's star in the sky (§9; decided with Lars, 27 November 2026), filled in the state's text color:
  - Nueva: a small circle outline
  - Aprendiendo: a filled point
  - Familiar: a four-pointed star
  - Dominada: a four-pointed star with four short points between its own
- **Flame (the streak, 27 November 2026):** a rounded teardrop flame with a smaller inner flame, drawn for Lyra in
  `src/ui/icon.tsx` like the other simple icons until the duotone set exists. **Lit** (today counted): filled `star`,
  the inner flame in `starText`. **Unlit** (today not counted yet, or the streak is 0): a 2dp `textMuted` outline with no
  fill. Lit and unlit differ in shape (fill or outline) as well as color, and the count or a label always sits next to it.
  Never `wrong` or red, never a "dying" or cracked flame (🔒 principle 7).

## 6. Motion

Lively everywhere, inside a budget. Springs give game pieces weight (pop, settle, fly); navigation and screens use calm
eased movement; ambient life (twinkling stars, drifting sky) lives on Home, Learn and the results screen.

### Tokens

| Token | Value | Use |
| --- | --- | --- |
| `durationInstant` | 100 ms | Press feedback, toggles |
| `durationFast` | 160 ms | Small fades, exits |
| `durationBase` | 240 ms | Screen and sheet entry, most transitions |
| `durationSlow` | 360 ms | Large movement |
| `durationScreen` | 300 ms | A screen arriving (Screens, below) |
| `durationScreenBlocks` | 200 ms | How long an arriving screen's blocks wait for it |
| `durationArriveStep` | 60 ms | Gap between blocks arriving on a screen (Entrances, below) |
| `durationCelebrate` | 600–1200 ms | Results and milestone sequences (whole sequence ≤ 2.5 s, skippable by tap) |
| `easeStandard` | cubic-bezier(0.2, 0, 0, 1) | Things that move on screen |
| `easeEnter` | cubic-bezier(0, 0, 0, 1) | Arriving |
| `easeExit` | cubic-bezier(0.3, 0, 1, 1) | Leaving (about 70% of the matching enter duration) |
| `easeGrow` | cubic-bezier(0.4, 0, 0.2, 1) | Growing out of something small: starts gently, so its origin is seen |
| `easeRelease` | cubic-bezier(0.34, 1.56, 0.64, 1) | Letting go of something pressed: past its size and back |
| `springPop` | dampingRatio 0.55, duration 350 ms | Correct match pop, badges appearing, stars brightening |
| `springSettle` | dampingRatio 0.8, duration 400 ms | Tiles sliding into place, drag release |
| `springSoft` | dampingRatio 1.0, duration 300 ms | Sheets, cards, anything that must not wobble |

Spring values are written as Reanimated 4 `withSpring` duration/dampingRatio configs; check the installed Reanimated docs
when implementing.

- 🔒 **Nothing pops in or out in one frame.** Everything that appears or leaves animates (at least a 100 ms fade).
- Leaving is quicker than arriving.
- 🔒 **Animations run on the UI thread** with Reanimated shared values and worklets, or inside Skia. Never React state per
  frame.

### Screens (decided with Lars, 8 December 2026; sketch "Transiciones de Lyra"; built, phone check pending)

**The movement says where you went.** A screen leaves the way it came (`easeStandard` both ways;
an activity leaves on `easeExit`), in less time than it took to arrive. Where a screen fades as it moves, it is solid by halfway, so two screens are not read through each other.
Built in `src/features/navigation/screen-motion.tsx` with Reanimated, because the navigator's own
animations do not take our curves or durations. Each route file wraps its screen (`movingScreen`): the router only holds a
screen for its way out when asked from inside it (a navigator's `screenLayout` is outside, and closing was a cut).

| Kind | Screens | Arrives |
| --- | --- | --- |
| A step further in | Everything not below: Estadísticas, a group, a word, llaves, Cuenta, Créditos | From a quarter of the width to the right, fading in, `durationScreen` |
| Perfil | Perfil | Grows out of the avatar, a round bubble at a tenth of the size that squares off as it fills the screen, `durationSlow` on `easeGrow` |
| Starting an activity | Session, Repaso, a Contrarreloj run, onboarding | Rises 12% of the height from 96%, fading in, `durationSlow` |
| In another's place | A group whose part a key just opened, llaves from the results, Trayendo tu progreso (§14) | Only fades in, over the screen it replaces. Nothing slides: the night of a part opening is never pushed up |
| Sheets and tabs | §13 | As §13 says |

With reduce motion every one is a `durationFast` fade. The night of a part opened from the group's own button fades in
over the group (`durationSlow`).

### Entrances (decided with Lars, 6 December 2026)

When a screen's content is ready, its blocks arrive one after another instead of all at once. Built as `Arrive`
(`src/ui/arrive.tsx`).

- **On a screen that opens over another, the first block waits `durationScreenBlocks`,** so the stagger starts as the
  screen reaches its place. Without a wait it played during the way in and went unseen (found on 7 December 2026). A tab
  has no wait. With reduce motion there is none either.
- **A screen with a lot to draw draws it after the slide** (`useSlidIn`, 7 December 2026: the group screen's words and
  sky, drawn during the slide, made it stutter on the A22), and its blocks then arrive with no further wait. Opened from Palabras it
  slides in with its top already on it (color, name and icon, the sky still empty) and the silhouettes of
  its chips and words, running past the bottom edge, with a lighter band crossing them from left to right every
  `durationShimmer` (900 ms; not with reduce motion), never a
  loading line; the content then fills them with a `durationInstant` fade.

- A **block** is what the eye reads as one thing: Lyra, a card, a section, a medal. Never each line of text.
- Each block rises `space.s3` and fades in over `durationBase` with `easeEnter`, `durationArriveStep` (60 ms) after the
  block above it.
- **Only the first 8 blocks are staggered.** Any block after them only fades in, as the eighth starts, so a screen is
  settled in under 0.7 s, plus the wait for a slide, and nothing waits on blocks below the fold.
- **A tab plays it once per run of the app** (Lars): tabs stay mounted, so coming back to one shows it as it was. A screen
  that opens over another plays it each time it opens.
- Screens that are plain lists of settings (Ajustes, Cuenta, Créditos) have no stagger: their slide is enough (Lars).
- **Inicio has none:** on a cold start it is built behind the splash, which is its entrance, and an entrance played there
  would be over before the splash lifts. Lyra and the Aprender card have their own life.
- The sky of a header (Perfil) stays still: it is the screen's own edge, and a block that rises would show the page
  behind it. What is under it arrives.
- A virtualized list staggers only the rows of its first screenful; rows mounted later by scrolling appear without it.
- With reduce motion: one `durationFast` fade, with no rise and no stagger.

### Performance budget on the A22 5G (🔒)

- **Touch is 60 fps:** game interactions, answer feedback, drag, scrolling and screen transitions hold 60 fps. If they
  don't, the change doesn't ship.
- **Ambient and celebration animation may dip, never below 45 fps.** Each ambient animation watches its own frame time
  (Reanimated `useFrameCallback`); if the average frame time goes above 22 ms in two one-second windows in a row, it stops
  itself and shows its still final state. The first 1.5 s after a screen shows it are not measured (mounting, art parsing
  and the first pop are slow on the A22 and froze Lyra for good, 9 December 2026), and a stopped animation tries again
  after 4 s; after a second stop it stays still for the rest of the visit (`src/ui/frame-budget.ts`).
- **At most 8 views animating at once** on a game screen, and **at most one ambient Skia canvas** per screen.
- A star field draws at most **150 stars**; a particle burst at most **60 particles**, gone within 1.2 s.
- Ambient animation **pauses** on game screens while an answer is being given, when the app is in the background, and when
  the screen is off.
- Measured on the A22 5G with a release-like build (not Expo Go dev mode) before a pull request claims it.

### Reduce motion (🔒 the system setting is always respected)

| Normally | With reduce motion |
| --- | --- |
| Springs and slides | 160 ms opacity fade |
| Ambient twinkle, drifting sky, parallax | Off, still image |
| Particles, confetti, constellation draw-in | Final state shown at once, with a short fade; the haptic and sound still play |
| Wrong-answer shake | None; the X icon and color carry it |
| Mascot animation | Still pose |

## 7. Sound and haptics

On by default, quiet, each switchable in settings. Word audio (pronunciation) is separate and always available.

| Event | Sound | Haptic |
| --- | --- | --- |
| Tap on answer tile / button | none | none (Android system default only) |
| Drag pick-up / drop | none | selection tick |
| Correct answer | soft rising two-note chime | light impact |
| Wrong answer | soft low single note (never a buzzer) | medium impact |
| Session complete | short warm phrase | success notification |
| Milestone (word mastered, pack done, streak 7/30/100…) | brighter phrase | success notification |

- 🔒 UI sounds follow the phone's media volume, like word audio, and have their own switch in Ajustes (changed by Lars
  in writing, 27 November 2026; before, they respected silent mode. `expo-audio` can detect silent mode, but only for the
  whole app, which would also silence recordings and listening games).
- 🔒 Word audio plays when the learner asks for it, with one exception: a new
  word's recording plays once by itself when its GameCard introduces it (changed by Lars in writing, 24 November 2026).
  It plays at the phone's media volume and has an off switch in Ajustes. Example sentences, reviews and games never play audio by themselves, except as a
  game's section in §14 says (Escribe la palabra's feedback; Escucha y elige, whose question is the recording; a quick
  check, which has no GameCard, plays the word once as it appears, under the same switch: changed by Lars, 27 November
  2026).
- Sounds are short (≤ 600 ms, celebrations ≤ 1.5 s), mixed quieter than word audio, and licensed (CC0 or made for Lyra,
  recorded in `assets/sounds/LICENSES.md`).
- **Built 27 November 2026:** four sounds in a bell-like "cristal" voice chosen by Lars, synthesized by
  `content/scripts/generate-ui-sounds.py`. The milestone phrase plays on a streak milestone (7, 30, 100, 365), instead
  of the session-complete one; word mastered and pack done have no moment on screen yet. Where a game plays the word as
  its feedback appears (Escribe la palabra), the answer's sound is left out so the word is heard alone.
- Haptics use `expo-haptics` (installed, approved by Lars on 24 November 2026; in Expo Go). `src/ui/feedback.ts` maps
  each event above to its sound and haptic; both switches are in Ajustes (§14). **On Android the "success notification" is
  one confirm tick** (`performAndroidHapticsAsync`, a firm tap where that is not available): the system's own success
  pattern is two pulses and felt like two events (found by Lars on the A22, 2 December 2026).
- 🔒 Feedback is never sound- or haptic-only: everything heard or felt is also seen.

## 8. Voice and copy

Spanish first (tú), written for 16–35. **Witty, dry humor** with a warm core: Lyra is the friend who's good at languages
and doesn't take itself too seriously.

- Humor lives in empty states, loading, results, streak messages, notifications and the mascot's lines.
- 🔒 **Never joke where clarity matters:** answer feedback (the correct answer is always stated plainly), errors that need
  an action, purchases, privacy, account and deletion text.
- 🔒 **Never mock the learner** for a mistake, a lost streak or being slow. No guilt ("Lyra está triste…"), no shame.
- At most one exclamation mark per screen. Short sentences. Buttons are verbs, 1–3 words ("Empezar", "Seguir", "Repasar").
- Every string goes through i18n. Jokes are written per locale: a translator may replace a joke with a local one instead
  of translating it, as long as the meaning of the screen stays the same.

Examples (es):

- Nothing to study: "No hay repasos pendientes ni palabras nuevas. Tu memoria está presumiendo."
- Wrong answer: "Respuesta correcta: **jacket** (chaqueta)" (no joke; "Era …" read as unfinished to a tester, 29 November 2026)
- Results, high accuracy: "18 de 20. Ya casi das miedo."
- Streak lost: "Racha a cero. Tu mejor marca, 23 días, sigue ahí."
- Streak lines on the session results (drafts for the native-speaker review, §16); each is the one line under the
  `WeekStrip`:
  - First day ever: "Día 1. Todo empieza en algún sitio."
  - Starting again after a loss: "Día 1 otra vez. Tu mejor marca, 23 días, sigue ahí."
  - Any other day: "Racha: 4 días"
  - 7 days: "7 días seguidos. Esto ya es un hábito."
  - 30 days: "30 días seguidos. Tu memoria te lo agradece."
  - 100 days: "100 días. Esto ya es un estilo de vida."
  - 365 days: "Un año entero. Sin palabras (bueno, con muchas)."
- Goal: "Meta de hoy: 14 de 20", "Meta de hoy cumplida". No nagging when it is not met: nothing is said.
- Daily reminder (drafts for the native-speaker review), title "Lyra", one body, chosen in this order:
  - A streak that is still alive on that day: "Tu racha de 4 días sigue viva. Una sesión la mantiene."
  - Reviews waiting by then: "8 repasos te esperan. Son unos minutos."
  - Otherwise, while there are words never studied: "Hay palabras nuevas esperándote."
  - With none of these there is no reminder that day: it never announces something that is not there.
  - 🔒 Never a threat ("perderás tu racha"), never about a streak already lost, never guilt (principle 7).

## 9. The constellation system

The brand idea, and an honest map of what you know.

- **A pack is a constellation.** A pack with more than 30 words is split into chapters of 10–30 words in its data; each
  chapter is its own constellation, and the pack is a region of the sky. The Learn tab shows the whole sky (Home showed the
  constellation being worked on until 3 December 2026).
- **A word is a star.** Its brightness comes from its derived FSRS state:

  | State | Star |
  | --- | --- |
  | Nueva (never studied) | Dim grey outline point |
  | Aprendiendo | Small soft lilac point with a glow |
  | Familiar | Bright celeste four-pointed star |
  | Dominada | Bright `star` gold star: four long points and four short ones between them, with a glow |
  | Due or overdue (any learned state) | Keeps its state's color, drops one brightness step and pulses gently until reviewed |

  Each state has its own color (decided with Lars, 27 November 2026), and size and shape change with it too, so the state
  never rests on color alone (§15). The `StateBadge` uses the same colors, so a color means the same state everywhere.

  The thresholds (stability in days per label) are defined once in `src/core/learning` and used by every screen.
- **Lines** connect a chapter's stars in the order they were first learned, drawn as you learn them.
- **Positions are deterministic**, computed from word ids with a seeded layout, so the same constellation looks the same on
  every device and after reinstall.
- The sky is always night (`sky` token), in light mode too. On the night screens and on Home's horizon the constellation is
  drawn on the screen's own sky with no card (§2).
- Tapping a star opens that word's detail.
- 🔒 A star never shows a brighter state than the data supports, and it dims when the word is forgotten.

**Built in phase 5 (25 November 2026), as decided with Lars:**

- **Chapters come from the pack:** a chapter is a topic cut into levels of 20 words, easiest first ("Comida 2": topic name
  and level number, both content in the learner's language), in the order the pack teaches them. Its title names it on
  Home, with how many of its words are lit, and on the sky screen, with "Capítulo 3 de 21" under it. The rules (leftover
  chapters, teaching order, levels never re-cut so stars never change constellation) live in `docs/ARCHITECTURE.md` (Data);
  a chapter is drawn like any other.
- **The chapter you are working on** is the one holding the word first answered most recently, or the first chapter. With
  a placement, quick checks and words first answered before it do not count, and it is the start chapter until a word is
  taught after it (§14, Prueba de nivel).
- **Layout:** each star lands a short way (16–34% of the card's height) from the one before it, chosen among 32 seeded
  candidates for the most space from the stars already placed, so the lines, which join the words in learning order, run
  along the sky like a constellation instead of crossing it. Words are taught in their chapter's order, so neighbours in the
  chapter are neighbours in the sky. The card is 4:3 (Home's is wider and shorter, 2.2:1, so the Aprender card stays near the top).
- **Stars:** the color comes from the word's state and the shape, size and brightness from its level; the shape grows
  with the state (decided with Lars, 27 November 2026). Nueva a dim outline (`starNew`, r 3, 50%); Aprendiendo a soft
  point (`starLearning`, r 3.4, 85%, blurred glow); Familiar a four-pointed star (`starFamiliar`, points 7.5, glow);
  Dominada a `star` gold star with four long points (10) and four short ones (5.5) between them, and a glow. Familiar and
  Dominada have a small `starlight` core. Level is the state's step minus one while a review is due: a due star keeps its
  state's color and takes the shape, size and brightness of the level below; the due stars pulse together between 100%
  and 45% every 2.2 s (still with reduce motion). Lines are `starlight`.
- **Taps:** tapping within 32dp of a star opens its word (a finger is wider than a star). The stars cannot be focused by a
  screen reader, so the chapter's words are listed under the constellation, and the card says how many stars are lit.
- **Budget (§6):** one Skia canvas per card, at most 20 stars (under the 150 limit); the pulse watches its own frame time
  and holds still if the average goes above 22 ms over a second.

### Groups and keys (decided by Lars, 27 November 2026; "Inside a group", "The language sky" and "Spending a key" built)

This replaces chapters cut into numbered levels. The rules and the data are in `docs/ARCHITECTURE.md` ("Word groups and
keys"); apart from the screen inside a group, the rest of this section describes the app until the others are built.

**Rules the learner sees**

- A group is every word of one topic. It opens in **parts** of about 25%, easiest words first.
- Finishing a part (80% of its words answered right on two different days) earns a **key** (`llave`). A key opens the next
  part of any group. The word "star" never means a key.
- 🔒 Keys are earned only by learning. They cannot be bought.
- Parts opened by the placement test earn keys too, and a placed learner still picks 3 groups for free.
- Ajustes "Nivel" only offers repeating the test.
- No spare keys: the learner never holds more keys than there are locked parts, and once everything is open, keys
  disappear from the screens.
- No chests, random rewards or prices: one finished part, one key, one part.

**Making keys visible (decided by Lars, 29 November 2026).** Keys were too hidden for a learner to know they need one
to go on. Four things say so, none of them a price or a prompt to buy (🔒 above):

1. **Aprender says why there is nothing new.** When no open part has a word left to meet, a line under the Aprender
   card's "Empezar" says what to do: with a key or a free pick, "No quedan palabras nuevas. Usa una llave para abrir otra
   parte." and a `secondary` "Abrir una parte" (the spend-a-key list); without one, "Para más palabras nuevas, termina
   Verbos · parte 1: 14 de 16." It shows only while it is true, so it has no close button.
2. **The `KeyChip` is always on Home** next to the streak, once there is a key to earn or hold (never once everything is
   open and no key is held). A ring around the key fills toward the next key: the learned words of the open part
   closest to finishing, out of those it needs. It opens the spend-a-key list. **A key not yet looked at turns the chip
   gold** (`star` fill, `sky` key and count) and pops once; opening the list turns it back. Pressed with no key, it opens
   the same screen, which then shows the way to the next key (below, "Why a key has not come").
3. **A notice while a key waits.** Under the Aprender card, a card: "Tienes una llave", "Abre la parte siguiente de
   cualquier grupo cuando quieras.", a `secondary` "Elegir qué abrir", and an X ("Ocultar hasta la próxima llave"). The
   X hides it **until the next key is earned**, never for good, so dismissing it once never leaves a learner stuck. It
   is left out while item 1 already says the same.
4. **The first key ever is explained once,** on the results that earn it: the key card's line becomes "Tu primera llave.
   Cada parte que terminas te da una, y cada llave abre la parte siguiente de cualquier grupo."

**Why a key has not come (decided by Lars, 2 December 2026).** A word counts for a key once it is right on two different
days, so a learner who studies a lot in one day can see a part stand still at "faltan 2". Three places say so:
- **Under the bar** of an open part (the group's header, `KeyProgress`; on the session summary, under the stat cards and only for today's words), a
  `caption` line: when words of the part were answered right today and are not learned yet, "Acertaste 2 hoy: cuentan
  cuando las aciertes otro día."; otherwise the rule, "Una palabra cuenta cuando la aciertas en dos días distintos."
- **The keys screen** (below) shows every open part on its way to a key, the closest first, with the line about today.
- **The chip** always opens that screen, not a single group, since several groups are usually close to a key.

What was looked at and dismissed is a choice for this phone only (`local_settings`: the number of keys ever earned when
the list was last opened, and when the notice was last hidden), so a restored phone may show them once more.

**The language sky was taken out (decided by Lars, 2 December 2026).** The screen with one star per group, reached from
Home, is gone with its route `/sky`: Palabras (§14 Learn) is the map of the groups now. The key chip and the spend-a-key
list (below) do not depend on it.

**Inside a group**

- One **part** at a time, with arrows between parts ("Parte 1 de 4"): its words as stars, drawn as §9 draws words, so a
  screen holds one part and never the whole group.
- A locked part's words show as very faint dots, with no names and no lines.
- Under the stars: a bar toward the next key and how many words are still needed, and "Abrir parte N · 1 llave" when the
  learner holds a key.
- No word counts for the group or its locked parts (Palabras' opened tiles are the exception, §14 Learn).

**Built (27 November 2026; not yet tried on the A22):**

- The header is the group's title. It opens on the part being studied: the first open one not finished, else the last
  open one. The arrows fade at both ends.
- **Sliding the stars sideways also changes part** (asked by Lars after trying it on the A22, 27 November 2026); the arrows
  stay, as the way a screen reader uses. The stars follow the finger, resist past the first and last part, and the next
  part slides in. A vertical drag still scrolls and a tap still opens the word. The sky screen's chapters slide the same
  way (`src/ui/swipe-pager.tsx`).
- Under an open part's stars, its progress to the key ("Faltan 6 palabras para la llave"). The bar sits on a `surface`
  panel, because its `surfaceSunken` track cannot be told from the night sky. A finished part says "Parte terminada.", a
  closed one "Cerrada. Las partes se abren en orden." The bar is left out once the learner holds a key for every part
  still closed, since another finished part would earn none.
- "Abrir parte N · 1 llave" is the screen's primary button, shown on whichever part is in view while this group has a
  part a key can open. Opening moves to that part.
- An open part lists its words under all that, as the sky screen does; they are what a screen reader walks. Tapping a
  star or a word opens it. A closed part's words are in neither the screen nor its labels.
- **Budget (§6):** one Skia canvas, at most 20 stars with the first pack's parts.

**Repasar este grupo** (decided by Lars, 28 November 2026; built 29 November 2026; Repaso in §14):

- A `secondary` button under the key progress, "Repasar este grupo", shown once any word of the group has been taught
  or checked (a lit star in any part); before that it is left out, not shown disabled. It sits under "Abrir parte N ·
  1 llave" when both show, so the screen keeps one primary action. It opens `/repaso?group=<id>`; `/repaso` with no
  group is the whole pack, for Home's row.
- It practises the group's taught words of every open part, not only the part in view (the parts are pages of one
  group, and a 10-item session would often not fill from one part).
- Its results show the key progress of the group's part the session brightened most, as Aprender's do (§14, Session
  results); practice-only answers brighten nothing, so a Repaso of only those shows the part being studied.

**Inside a group, redesigned (decided with Lars, 1 December 2026; built the same day, seen in the iOS simulator, not yet
on the A22).** The stars looked random and the screen
had no order. Of four drafts Lars chose the mix: the tile's color at the top, a small sky inside it, the words below. It
replaces the layout of "Inside a group" above; its key rules stay.

- **Not a night screen any more:** it follows the theme (§2). Only its two skies are night.
- **Header card,** top to bottom: the back button and the group's icon; the group's name; the **preview** of the part in
  view on a `sky` card; under it, in an open part, the progress to the key ("Faltan 6 palabras para la llave" with its
  bar, or "Parte terminada."). The card takes the tile's look (§14 Learn): the category `tile` tone with `onTile` for a
  group started, else `surfaceSunken`, a dashed border and an outline icon. A system font that grows the name or the line
  under the sky grows the card.
- **Small constellations** (decided with Lars, 1 December 2026): a part's words, in the order they are taught, are cut
  into groups of **4 to 7** (a part of fewer than 4 is one group; `clusterSizes`). A group is not all of the part
  joined: it is a small constellation of its own, scattered in a place of its own, and **its lines are drawn only once
  all its words are Familiar or better**. So a line is something earned, and the words that share one were taught
  together. Lines form a tree over the group (each star joined to the nearest one already joined), not a chain. No line
  joins words of two groups, and a group with a word still short of Familiar has none.
- **Preview:** the groups take bands of the strip **from left to right in the order they are taught**, so the stars
  light and the lines appear from the left as the part is learned. Inside its band a group is scattered freely (each star
  put where it keeps its distance from the others, no grid), its words going from left to right in the order they are
  taught, seeded from the word ids so it is the same on every device. A
  star's look is its word's state (§9, as everywhere). At most 20 stars, scaled to fit; no names. The whole card is one
  button, "Ver la constelación en grande": single stars are too small to press.
- **Full screen** (a night screen): the group's name as the title with "Parte 1" under it, and a close button. The same
  small constellations **one under the other**, each scattered freely over a few rows of room (columns of four, three when a term would be split or the system font
  is large, two from a font scale above 2, so a name is never over another), its words going from top to bottom in the
  order they are taught, with **each word's term under its star** (up to two lines). It scrolls. Pressing a star rings it and shows a card
  at the bottom with the term, its translation and its audio; pressing the card opens the word's detail. A screen reader
  hears one button per star, "water, Familiar".
- **Parts:** a row of chips, "Parte 1", "Parte 2"…, in place of the arrows, wrapping when they do not fit. A closed part's
  chip shows a lock, or a key when a key or free pick can open it now, so it can be found from an open part. Sliding the
  header sideways still changes part. A screen reader hears the chips as one choice, with open or closed.
- **An open part:** its words under the chips (as today), and "Repasar este grupo" as the primary button **pinned at the
  bottom**, once any word of the group has been taught or checked. It has no button to open another part.
- **A closed part:** a preview of faint dots (not pressable), no words, a lock with "Las palabras aparecen al abrir la
  parte.", and **no Repasar**: to practise, the learner goes back to an open part. At the bottom, when this part can be
  opened now, "Abrir parte 2 · 1 llave" (or "· gratis") with a key icon, the only button. Otherwise no button: "Termina
  una parte abierta para ganar una llave." when it is next in order, or "Cerrada. Las partes se abren en orden."
- A group with studied words but no open part (only history from before parts existed) therefore has no Repasar here;
  its words still come up in Aprender and Home's Repaso.
- The session results draw the same preview (§14, Session results).
- Nothing animates but the existing due pulse (still with reduce motion). **To check on the A22:** the preview's 20 stars
  at that size, the full screen's frame rate, and the chips of a 4-part group at 360dp.

**Choosing the starting groups** (onboarding, after the level step, and after the placement test for "Sé algo"; built
28 November 2026)

- Every group in a list with its name and a **subtitle** that describes it, and **no word counts**: a large number could
  put a learner off a group. The pack's suggested 3 are preselected and can be changed. "Empezar con estos 3".
- Names and subtitles are content in the learner's language, stored in the word pack.
- A group the placement test opened completely is not offered, since a free pick could do nothing there. With fewer than 3
  left, the learner chooses that many; with none, the step is skipped.
- Built as "¿Con qué grupos empiezas?" with a line under it ("Elige 3 grupos de palabras. Abrirás más con llaves, que se
  ganan aprendiendo.") and a `MultiChoiceList` (§11), one card per group, the suggested ones first (so the chosen cards are in view), then
  the rest in the pack's order. Exactly 3 (every group of a pack with fewer).
  The button is never disabled: pressing it with fewer chosen says "Elige 3 grupos para seguir.", and choosing a fourth
  says "Ya tienes 3. Quita uno para elegir otro." (both above the button, where the press was, in a polite live region).
- The choice is a draft until the first session starts (the size step's "Empezar"), so back still changes it; then the
  first part of each group opens with a free pick.
- Only new learners see it. A learner who finished onboarding before it existed keeps the pack's suggested parts open,
  as before, and their free picks wait for the spend-a-key list.

**Spending a key**

- A list of what can be opened (the next part of each group), one marked **Recomendado**, which never blocks another
  choice. No word counts. The key can be kept for later.
- Reached from the key counter and offered on the session results when a key is earned.

**The keys screen (redesigned with Lars, 2 December 2026; sketch "A + B"; not yet seen on the A22).**
`src/features/groups/key-list-screen.tsx`, route `/keys`. It replaces the plain list of "Spending a key, built". A night
screen titled "Llaves", top to bottom:
- **The count:** a large key (`star` with one or more, `textMuted` with none), "1 llave" / "0 llaves" in `display`, and
  under it "Una llave abre la parte siguiente de cualquier grupo." or, with none, "Termina una parte para ganar una"
  (and "Puedes abrir 3 partes sin gastar llaves." for a learner with free picks).
- **Elige qué abrir** (only when something can be opened): the parts as tiles in two columns, in the look of Palabras'
  group tiles (`KeyTile`: the group's `tile` color and icon, its name, "Parte 2 · 1 llave" or "Parte 1 · gratis", and for
  a group not started its subtitle). They are a radio group: the chosen one has a `star` outline and a check (never
  color alone), the recommended one comes first with a "Recomendado" mark and is chosen to begin with. What Recomendado
  picks is in `docs/ARCHITECTURE.md` ("The spend-a-key list"). One column at large system fonts, as in Palabras.
- **La más cerca** (with nothing to open): the open part closest to a key, large (`NearestPart`): name, "Parte 1", the icon,
  "14 de 16 palabras" on its own line (the part's number and the count never share a line, so they are not confused), the bar in three stretches (`KeyBar`: what counts, in `primary`; what was answered right today and
  counts from another day, the same fill at 40%; what is left, the empty track), a legend ("12 cuentan · 2 mañana · 2 por
  aprender") and, when words wait, a card with what the key still needs, counted in the words missing and never in
  the words waiting: "Para obtener la llave, responde correctamente mañana 2 de las palabras que acertaste hoy." (or,
  when the words waiting are fewer than those missing, "Las 2 palabras que acertaste hoy se sumarán mañana si las
  respondes correctamente de nuevo."). The tone of this screen is plain and formal ("responde", never "acierta esas"). It opens the group.
- **Otras partes en camino** (or **También en camino** under the tiles to open): the other open parts as tiles with
  their bar and "faltan 5" / "2 cuentan mañana", each opening its group. Every tile is the same size (`keyTileMin`, tall
  enough for a two-line name; a longer name is cut at two lines): the name and the part above, the count, the bar and the
  note pinned below, so the bars line up across a row.
- **¿Cómo se gana una llave?** at the very end: a quiet row with an information icon that opens a sheet from below (a
  `Modal`, which fades instead of sliding with reduce motion) with the rule in four lines and "Entendido".
- "Ahora no hay nada que abrir. Termina una parte para ganar una llave." only when no part is on its way either.
- The buttons below stay pinned.
- "Abrir con 1 llave" (or "Abrir gratis") is the primary button; "Guardar la llave para más tarde" (or "Ahora no")
  closes the list and spends nothing. Both stay pinned under the list, which scrolls (a pack has about 20 groups). Opening goes to the group, on the part just opened. If it can no longer be opened,
  "Esa parte ya no se puede abrir. Elige otra." above the buttons, in a polite live region.
- **Ways in:** the `KeyChip` on Home (left of the streak, while the learner holds a key; at the largest text sizes Home's
  chips wrap under the name instead of leaving the screen; it says "1 llave. Elegir qué abrir" to a screen reader); on
  Aprender's "Abrir una parte" button (Making keys visible, above), which also serves a learner with free picks left; on the session results, a panel "Has ganado una llave" with "Elegir qué abrir" when the
  session earned one (not in onboarding's first session, which cannot earn one). From the results, the list replaces the
  results, so closing it goes back to Home.
- The group screen's button spends a free pick too while one is left ("Abrir parte 1 · gratis").

**Opening a part: the key turns (chosen by Lars, 7 December 2026).** Spending a key or a free pick has a screen of its
own, over the group's, whichever way the part was opened (the group's button, or the keys screen, which hands over to the
group on that part). Night (`sky`) with a still `StarField`; in the middle the padlock, `assets/padlock/Unlock_Padlock.json`
(2 s at 60 fps) played by Skottie. The lock is violet with a lilac shackle and a gold key (its first near-black version
read as a hole in the light behind it), on a wide, soft violet glow (`primary`). At the file's `click` marker come the
`milestone` haptic and sound and the text: above the lock, large and gold (`display`, `star`), "¡Parte 2 abierta!"; below
it the group's name and how many new words it has; and a primary "Siguiente" pinned at the bottom. The open lock stays;
"Siguiente" fades the screen away to the group
with that part chosen and its words listed (asked by Lars, 7 December 2026: it must not leave by itself).

A tap elsewhere skips to the end. The frame watchdog ends the movement if the phone cannot keep 45 fps. With reduce
motion the screen shows the open lock at once, still. A screen reader hears the first line. It plays once.

**Decided (Lars, 27 November 2026)**

- The session results count the key of the **part being studied** (Home did too until 3 December 2026; the language sky it was
  once opposed to was taken out on 2 December 2026).
- The key counter sits at the top of Home, next to the streak (built 28 November 2026, shown while a key is held).
- The 20 subtitles of the first pack are approved (`content/packs/en-es/topics.txt`).

**The results show the part being studied** (built 28 November 2026): of the open parts not finished, the one with the
word most recently taught, else the first of them, else the last open part. Redrawn on 2 December 2026 as the preview of
the group's screen (§9, "Inside a group, redesigned"): the part's small constellations from left to right, with a chip
naming the group and the part. See §14, Session results. Home showed it too until 3 December 2026 (§14, Home).

## 10. The mascot: Lyra

Lyra is Lars's dog, drawn with a starry pattern in her coat. Art by Lars; Lars owns it, and the license and ownership note
live in `assets/mascot/LICENSE.md` like any other content. **Not needed for 1.0.0:** the placeholder ships until the art
is ready, and nothing waits on it.

- **Where she appears:** Home (since 3 December 2026, §14), onboarding, Misiones (§14), empty states, session results,
  streak and milestone moments, the profile, loading longer than 1 s.
- 🔒 **Where she never appears:** on the game board or over an answer, during a purchase, in error dialogs that need action.
- Never mocks, never sad at the learner. She reacts with the learner, not to them.
- If her art cannot be read, a placeholder fills the slot at the same size: a Dominada word's star (§9) without its glow
  (asked by Lars, 30 November 2026, when it was also the splash and the icon). The splash and the icon are her now
  (§5, §14 Start-up).

### Art brief (what the art needs, when Lars starts on it)

- **Character:** recognizably Lyra (her breed, ears, proportions, one signature trait), simplified into a few flat
  shapes. The coat carries a constellation pattern: small `star`-gold points joined by thin lines, the pattern consistent
  in every pose. Mature and friendly, closer to a well-made app icon than a cartoon.
- **Construction:** flat shapes, no gradients or textures (they cost frames and look muddy at small sizes), 2–3 body
  colors plus the star gold, a clean silhouette that reads at 48dp. Works on `background`, `surface` and the night `sky`
  in both themes: test it on `#FAF8F3`, `#121027` and `#1C1A3A`.
- **Poses (one file each):** neutral, happy, celebrating, curious (empty states), sleepy (streak paused, offline),
  listening (audio games). Priority if only a few: neutral, happy, curious.
- **Sizes it must hold:** 48dp (chips, avatar), 96dp (empty states), 200dp (onboarding, results).
- **Files:** vector SVG per pose (Figma or Illustrator export, outlined text, no embedded images), artboard square with
  the character centered and ~8% padding. Animation later, optional: Lottie JSON without expressions or image layers
  (Skottie plays it through Skia), ≤ 3 s loops, ≤ 100 KB each.
- **Ownership:** a one-line note that Lars made it and grants Lyra the right to use it, for `assets/mascot/LICENSE.md`.
- **As built (6 December 2026):** Lars delivered two Lottie files instead of SVG poses: `assets/mascot/Lyra.json` (whole
  dog) and `Lyra_Avatar.json` (head only, used by `MascotSlot` at 48dp). Each is 512×512 at 30 fps, under 100 KB, with
  one marker per pose (`idle`, `happy`, `curious`, `listening`, `celebrating`, `sleepy`, `sad`, `surprised`) and the
  same frames in both. Lars re-exported them on 6 December 2026 with smoother motion: 285 KB each, over the 100 KB of the brief, with the same 35 shapes (so the same drawing cost) and five times the keyframes; the test now allows 350 KB, and the A22 decides whether that is fine. `MascotSlot` takes a `pose`, loops that segment through Skottie (poses never cut or blend: every pose has a way in from rest and a way out to rest, and every loop's last frame is a copy of its first; `tooling/mascot/build.py` makes these from the exported files in `tooling/mascot/source/`, and `transitionTo` in `mascot-poses.ts` chains the segments: she winds up the loop she is in, forward or back to whichever end is nearer, at twice her own speed and in 500 ms at most (`duration.lyraHurries`, `lyraHurrySpeed`; it was 300 ms at any speed, which read as a scrub, softened 9 December 2026), leaves it, and enters the next, so a change takes under a second (7 December 2026: finishing the whole loop first made her celebrate seconds late)), holds its middle frame with
  reduce motion and stops at 45 fps (§6). `sad` exists in the art but no screen uses it (she is never sad at the learner). Skottie cuts off whatever leaves the
  512×512 composition, so nothing a pose draws may cross its edge: in `curious` her tilting head swings the question mark
  about 19 units past the left edge, so `Lyra_Avatar.json` has its `Camera_Bust` moved 34 units right (6 December 2026) and
  `MascotSlot` pulls it back. Lars should make the same change in his source file, or the next export loses it.

## 11. Components

Each lives in `src/ui` and takes only tokens. Every component has light, dark, pressed, disabled (where it applies),
largest-font and long-text states.

- **ThemedText:** every piece of text, in one type-scale style and one palette color. Nothing sets `fontFamily` or a size
  by hand.
- **Press-down (shared by everything tappable):** the surface scales to 0.97 and drops one elevation level while pressed.
  Color, border and scale changes run as Reanimated CSS transitions on the UI thread: `durationInstant` going down; let
  go, the scale springs back in `durationBase` going a little past its size (`easeRelease`; plain and quick with reduce
  motion).
- **IconButton:** 48dp round, one icon, a required accessibility label; a soft `primarySoft` fill when it is on (for
  example audio playing).

- **Button:** `primary` (filled `primary`, `onPrimary` label), `secondary` (`surface` with `border`, `text` label),
  `ghost` (text only), `danger` (`surface` with a `wrong` border and `wrong` label, `wrongSoft` when pressed). Pill
  shape, 56dp (`ghost` 48dp; `large`, 64dp with `bodyStrong` type, for the buttons that close a screen), `label` type,
  optional leading icon. 🔒 At most one `primary` button per screen.
  🔒 `danger` is only for the final tap of an action that cannot be undone (deleting the account), never for a step that
  only leads to one, and it is outlined, not filled, so it never competes with the screen's `primary`. Its label and
  outline are checked for contrast on `background` and `surface` in both schemes (`contrastPairs`). Avoid disabled buttons: keep them enabled and explain on tap; when truly disabled, use
  `textDisabled` and say why next to it.
- **AnswerTile:** `surface`, `radiusLg`, `elevation1`, min height 64dp, `bodyStrong`, wraps to 3 lines. States: idle,
  pressed (drop + 0.97), selected (`primarySoft` + 2dp `primary` border), correct (`correctSoft` + `correct` border + check
  icon), wrong (`wrongSoft` + `wrong` border + X icon), disabled-after-answer (50% opacity of content, not of the tile).
  🔒 A tile never changes size with its state: the icon has a reserved `iconSm` slot on each side in every state, so a
  check or X appearing never re-wraps the text (found on the A22, 24 November 2026). A tile fills the height its parent
  gives it, so tiles side by side are always the same height.
- **GameCard:** the word being studied. `surface`, `radiusXl`, `elevation2`, `wordHero`, optional audio button and hint
  row. A thin category-colored accent along the top.
- **Verbs are named "to eat" (Lars, 29 November 2026):** a pack may give a word a citation form, shown wherever the word
  stands on its own (cards, prompts, tiles, the feedback sheet, the Palabras list) and said by its recording. Completa
  la frase keeps the bare word, which goes inside the sentence. Escribe la palabra accepts it with or without the
  prefix. It is pack data (`citationForms` in `pack.meta.json`), so a pair with no such form shows the term.
- **One translation on screen (Lars, 29 November 2026, after a tester found "word1 / word2" confusing):** games, the
  feedback sheet and the Palabras list show only a word's **first** translation. The GameCard (new word, word detail)
  adds the others under it in `textMuted`: "También: empezar". The others stay in the pack, so no game offers a second
  right option and search finds every one. Word Match never puts two tiles that would read the same in one round.
- **SessionHeader:** close button (left, labeled "Salir de la sesión"), progress bar of items done / session size, no
  timer. Closing asks for confirmation only when answers would otherwise be unsaved; answers already given are kept.
- **ProgressBar:** pill track in `surfaceSunken`, fill in `primary` (session) or category color (pack). Animates with
  `springSettle`. A session's bar lights up for an instant each time it grows (`onPrimary` at half strength, in
  `durationInstant`, out in `durationSlow`; none with reduce motion).
- **FeedbackSheet:** slides up from the bottom after each answer (`springSoft`; a 160 ms fade with reduce motion; leaves
  with `easeExit` in 70% of `durationBase`). Background `correctSoft` / `wrongSoft`, so the headline can be set in
  `correct` / `wrong` at 4.5:1. Correct: check icon, "Correcto", "**jacket**: chaqueta", audio button, "Seguir". Wrong: X
  icon, "Incorrecto", "Respuesta correcta: **jacket** (chaqueta)", audio, "Seguir". Never covers the answer the learner gave.
- **AudioButton:** an IconButton with the speaker icon and the label "Escuchar"; plays word or example audio; the on
  state shows while it plays.
  **Slow sentence (Lars, 29 November 2026, from a tester):** where the example sentence can be played (the GameCard: new
  word and word detail), a second AudioButton with a **turtle** icon sits beside the speaker, labelled "Escuchar la frase
  despacio". The word itself has no slow button. The turtle is drawn for Lyra like the other icons. From a
  system font scale of 1.3 the two buttons sit under the sentence, which keeps the card's width.
- **SwitchRow:** a setting that is on or off: its name (`body`) with one `caption` line in `textMuted` under it, and a
  switch at the end (`primary` when on). The whole row (56dp min) toggles it, and a screen reader reads it as one switch.
- **StateBadge:** learning state icon + label (§5), shape and color from the state, matching its star: Nueva `textMuted`,
  Aprendiendo `primaryText`, Familiar `familiarText`, Dominada `starText`.
- **Card / ListRow / grouped list:** `surface`, `radiusXl` for cards; rows 56dp min with `radiusMd` grouping, chevron for
  navigation. Long lists are virtualized.
- **ScreenHeader:** the top of a screen that opens over another (Palabras, a word, Estadísticas): the title in `display` (it
  shrinks, down to the `heading` size, before it would break; then it wraps) with
  an optional `caption` line under it, and a close `IconButton` (labeled) at the end. Without a title, only the button.
- **FilterChips:** a horizontal row of pill chips that filters a list by one choice. Idle: `surface` with a 1dp `border`;
  chosen: `primarySoft` with a `primary` border. At least 48dp tall, `label` type, wraps onto more lines when the labels do not
  fit (§13: no sideways scrolling on a tab screen). A radio group for screen readers, so it says which chip is chosen.
- **SearchField:** a one-line box for searching a list: `surface`, 1dp `border`, `radiusLg`, at least 48dp tall, `body` type,
  the placeholder in `textMuted` (also its screen reader label). No auto-correct or auto-capitals; it clears with the
  keyboard's own button.
- **TextField:** a one-line box to type into, with its label above in `label` type (`textMuted`; also what a screen reader
  calls it) and an optional error under it. `surface`, 1dp `border`, `radiusLg`, at least 48dp tall, `body` type, no
  auto-correct or auto-capitals. With an error, the border turns `wrong` and the error is written in words in `caption`
  `wrong`, announced politely: the border is never the only sign. It takes a keyboard kind (`email`, `numeric`) and
  `maxLength`, so a code box cannot take a seventh digit.
- **CodeField:** a code typed into one box per digit, for the emailed sign-in code. The label sits above in `label` type
  (`textMuted`). The boxes share the row equally, at least `buttonHeight` (56dp) tall, `surface` with a 2dp `border`,
  `radiusMd`, the digit in `title` type; the box waiting for the next digit has a `primary` border while the field has
  focus, and every box turns `wrong` with an error. One invisible input lies over the whole row, so a tap anywhere focuses
  it, and the keyboard, pasting, the phone's code suggestion and a screen reader work as in any text field; the boxes are
  hidden from a screen reader, which reads the input ("Código", with its digits). Non-digits are dropped and it never takes
  more digits than it has boxes. The error is written in words under the row, announced politely.
- **Checkbox:** a 24dp box with a 2dp `textMuted` outline beside its sentence in `body` type; ticked, the box fills
  `primary` with an `onPrimary` check. The whole row is the touch target (at least 48dp). When it must be ticked and is not,
  the outline turns `wrong` and a line in words appears under it. No links inside the sentence (they would be smaller than a
  touch target): a link is its own control next to it.
- **SegmentedControl:** pill, used for 10 / 20 / 30 session size and similar small choices. A `surfaceSunken` track with
  segments at least 48dp tall in `label` type; the chosen one fills `primarySoft` with a 2dp `primary` border. Segments
  that no longer fit side by side wrap. A radio group for screen readers.
- **ChoiceList:** a few large choices, one card each (`surface`, 2dp `border`, `radiusLg`, at least 64dp), with a
  `bodyStrong` label and an optional `caption` line under it. The chosen card fills `primarySoft`, gets a `primary`
  border and shows a check in room that is always reserved, so choosing never re-wraps the text. Nothing need be chosen
  at first. A radio group for screen readers. A card can carry a short mark over its label (`badge`, a `starText`
  outline pill in `label` type, such as "Recomendado"); it is read first by a screen reader and never decides the choice.
- **KeyChip:** the keys held: a `star` key and the count in a `surface` pill, at least 48dp. Pressable where it opens
  the spend-a-key list (Home); display only inside that list.
- **MultiChoiceList:** the same cards for choosing several; each card is a checkbox for screen readers.
- **StarField:** the night screens' background and the stars of Home's horizon (§2): one still Skia canvas filling its
  parent behind the content, seeded per screen. Decoration: screen readers skip it.
- **Chips:** `StreakChip` (streak count + icon), `GemChip` (gem balance), `XpChip`. Tabular numbers, `label` type,
  animated count-up with `springPop` when they change.
  **StreakChip (specified 27 November 2026):** a pill (`surface` with a 1dp `border`, at least 48dp tall) holding the
  flame (§5; lit or unlit) and the count in `label` with tabular numbers, in `starText` when lit and `textMuted` when
  unlit. Pressing it opens Estadísticas. A screen reader reads "Racha de 4 días, hoy cuenta" or "Racha de 4 días, hoy
  todavía no", then the button role. At the largest font it grows taller, never cuts the number.
- **WeekStrip (27 November 2026):** the current week, Monday to Sunday, as seven columns of a 24dp mark over the
  weekday's initial (`caption`, `textMuted`, `Intl.DateTimeFormat` with `weekday: 'narrow'` in the interface language, so
  it is never written by hand). A counted day is the lit flame; a past day not counted is a small `textMuted` dot (not a cross, never red);
  today not counted yet is a 2dp `primary` ring; a day still to come is a `border` dot. Today's initial is in `text`.
  The columns share the row equally and fit 320dp at the largest font. Decoration for screen readers, which read the sentence of the block it belongs to.
- **TimeStepper (27 November 2026):** a time of day picked in steps of 15 minutes: a `chevronLeft` and a `chevronRight`
  `IconButton` (labeled "Antes" and "Después") around the time in `title` with tabular numbers, formatted by `Intl` in the
  interface language (so 12 or 24 hours follows it). It stops at 06:00 and 23:00; a button at its limit is disabled. A
  screen reader hears the new time after each press.
- **GoalProgress (27 November 2026):** today's daily goal: a `ProgressBar` (fill `primary`, full width) with one
  `caption` line over it ("Meta de hoy: 14 de 20"). Reached, the bar is full and the line becomes "Meta de hoy
  cumplida" in `starText` with a 16dp check (`size.iconXs`) in `star` before it (decorative). A screen reader reads the line only.
- **TabBar:** a floating pill with the five tabs of §13, duotone icons with labels always visible, active tab filled
  `primary`. A tab whose feature is not built yet shows as "Pronto" (§13).
- **Sheet and Dialog:** sheets from the bottom with `radiusXl` top corners, `springSoft`, `scrim` behind; dialogs only for
  destructive confirmations.
- **EmptyState:** mascot pose, one line of copy (humor allowed), one action.
- **Toast:** short confirmations at the bottom above the tab bar, 3 s, never for errors that need an action.
- **Constellation:** the Skia view from §9, with no background of its own (it draws on whatever sky it sits on, with its
  category glow), in a static mode (lists, thumbnails) and a live mode (Home, Learn, results). Live
  mode lets a tap choose a star and pulses the stars that are due; static mode only draws.
- **MascotSlot:** fixed-size frame (48, 96 or 200dp, and 150dp for Home) that shows a mascot pose or the placeholder, a Dominada
  word's star (§10). Decoration: screen readers skip it. It takes a pose once there is art to choose from.

## 12. Libraries this design needs

- `expo-font` (installed): Bricolage Grotesque and Figtree.
- `@shopify/react-native-skia` (installed, approved by Lars on 24 November 2026; in Expo Go): the one drawing engine for
  the constellation, glows, particles, duotone SVG icons (`ImageSVG`) and mascot animations (Skottie plays Lottie files).
  🔒 It replaces react-native-svg and lottie-react-native, which are not added.
- `expo-haptics` (installed, approved by Lars on 24 November 2026; in Expo Go): haptics.

## 13. Navigation

Five destinations, all in the tab bar from the start. A tab whose feature is not built yet is a **"Pronto" tab** until
it is (decided by Lars, 29 November 2026; this replaces the earlier rule of no tab bar under three destinations and no
"coming soon" tabs, because Lars wants to see the whole app together now):

| Tab | Route | Holds | Ships |
| --- | --- | --- | --- |
| **Palabras** (Learn) | `/words` | Word list with filters by state, word detail | Built |
| **Misiones** (Quests) | `/quests` | Daily and weekly quests and achievements (§14 Misiones); gems, themes and powerups later | Built (before the closed test, Lars, 29 November 2026) |
| **Inicio** (Home) | `/` | Today: Aprender, Repaso, Contrarreloj (§14), Lyra, daily goal, streak. Header: target language switch, profile (avatar) | Built |
| **Ligas** (Leagues) | `/leagues` | Weekly leagues and divisions | "Pronto" until after validation |
| **Comunidad** (Community) | `/community` | Friends, clans, private matches. No free-text chat: presets and emotes only | "Pronto" until after validation |

**Inicio is in the middle** (decided by Lars, 30 November 2026; sketch "Navegación: Inicio en el medio"; built):
the tabs run Palabras, Misiones, **Inicio**, Ligas, Comunidad, in the bar and on screen. The app opens on Inicio; the
learner swipes left for Palabras and Misiones and right for Ligas and Comunidad (The bar, below).

The Learn tab is "Palabras", not "Aprender", so it never collides with the Aprender session mode. Tab labels are final
when the copy is reviewed; the routes are in English, the labels come from i18n.

**Profile lives in the avatar, not the bar.** The five slots go to the five destinations, so Perfil (Estadísticas, the settings,
Cuenta, Créditos) opens from the avatar in Inicio's header, as §14 Profile already says. The Palabras, Estadísticas, Cuenta
and Ajustes buttons at the bottom of Home leave when the bar arrives: Palabras becomes its tab, the others move into Perfil.

**The sky left Inicio** (Lars, 3 December 2026): Lyra took the constellation's place on Home (§14); Palabras is the way
to the groups.

### The bar (decided with Lars, 29 November 2026)

- **Floating pill.** `tabBarHeight` (64) tall, `radiusPill`, 16dp (`s4`) from each side of the screen and 12dp (`s3`) above
  the system navigation inset. Light: `surface` at `elevation2`. Dark and night screens: `surfaceRaised` with a 1dp
  `border` (§2 Dark mode: no shadows). The pill is opaque; there is no blur behind it, so it costs nothing while content
  scrolls under it.
- **Content scrolls under it.** Every tab screen pads its scrolling content at the bottom by the pill's height, its gap and
  the inset, plus `s3`, so the last row can always scroll clear of it. Toasts sit above the pill.
- **The page fades out behind the pill** (3 December 2026): from `s7` above the raised circle down, a gradient goes from
  clear to the screen's `background`, solid from a quarter of the way down the pill to the bottom of the screen, so what
  scrolls under the pill never competes with it or shows below it. It takes no touches, comes and goes with the pill, and
  is a static style (no blur, no canvas).
- **Each tab:** a 24dp icon over its label, the whole tab at least 48dp tall and as wide as a fifth of the pill. Active: the
  filled icon in `primary` and the label in `primaryText`, over a `primarySoft` pill behind the icon. Inactive: the
  duotone icon and the label in `textMuted`. Until the duotone set exists (§16), the five icons are simple paths in
  `src/ui/icon.tsx` like the others.
- **"Pronto" tabs in the bar:** icon and label in `textDisabled` (like any active tab while it is the one in view), with a
  12dp lock badge on the icon's top right corner.
  They can be pressed like any tab. A screen reader hears "Ligas, pronto, pestaña 4 de 5".
- **Inicio, the middle tab** (30 November 2026, with the order above): its icon sits in a 48dp circle raised 20dp (`s5`) above
  the pill's top edge, so the center of the bar reads as home. Active: `primary` fill, the icon in `onPrimary`, a soft
  `primary` glow, the label in `primaryText`. Inactive: `primarySoft` fill with a 1dp `border`, the icon and label in
  `textMuted`. Its touch target covers the raised circle and the label.
  Tab screens' bottom padding and toasts clear the raised circle, not only the pill.
- **Swiping between tabs** (decided by Lars, 30 November 2026; built with Expo Router's swipeable tabs, which use the
  native pager `react-native-pager-view` through `react-native-tab-view`, approved by Lars the same day): the five tab
  screens sit side by side. A horizontal swipe on a tab screen moves to the neighbouring one, the screen following the
  finger; how far or fast it must go, and how it settles, are the system pager's. No wrap-around at the ends. "Pronto"
  screens are in the row like any other. The bar's active mark follows the pager: as the screen moves, the mark of the
  tab being left fades out and the neighbour's fades in (icon, soft pill or circle fill, and label), on the native side.
  What a screen reader hears changes when the screen it moves to is chosen. A swipe gives no haptic: the screen
  following the finger is the feedback, and a tick once the pager settles would come late. 🔒 **Tab screens have no horizontal gestures of their own** (no sideways scrolling, carousels, swipe-to-delete
  or horizontal drags), so the swipe always means "next tab". `FilterChips` wraps onto more lines. Screens opened over
  the bar (sessions, games, the sky) are not in the pager and keep their own gestures. If a tab screen ever needs a
  sideways gesture, it is weighed against the swipe then (§16). The screens are mounted with the bar and load when they
  come into view; Inicio's ambient animation pauses while it is not the screen in view. The pager holds 60 fps on the
  A22 (§6). Screen readers move between tabs with the bar.
- **Closing** (3 December 2026; the way out changed on 8 December 2026, phone check pending): every screen opened over another moves out the way it came,
  with its content on it (§6 Screens), and only then leaves the stack, because Android's own closing animation can start
  with the screen already emptied. A sheet (the language menu, editing the profile) slides down while its scrim fades
  (`durationBase`, `easeExit`). With reduce motion both are a `durationFast` fade. A replace is not a closing.
- **Where it shows:** on the five tab screens only. Everything opened from them (session, sky, group, word detail, Perfil,
  Ajustes, onboarding, the placement test) opens over the bar and hides it, as screens open today.
- **Switching tabs:** pressing a tab slides the row to it, so pressing and swiping move the same way; the newly active
  icon does a small `springPop`; a light selection haptic. Pressing the active tab scrolls its screen to the top. With
  reduce motion a press does not slide: the screen fades in (`durationFast`), and the pop is dropped.
- **Android back** on any tab but Inicio goes to Inicio; on Inicio it leaves the app.
- **Night pill** (11 December 2026, built with the scene): the pill is opaque violet (`nightScene.tabBar`) with a 1.5dp lilac edge
  and no shadow. The tab in view has a rounded mark behind its icon and label (`nightScene.tabActive`, a lilac edge), a layer
  that fades in whole, with the icon filled and the label in `text`. Inicio's raised circle is unchanged.
- **Night tabs** (11 December 2026, design/REDESIGN-2026-12.md): the five tabs are night screens in both schemes, so the
  pill is always the dark one. A screen opened over the tabs hides it as before.
- **Labels and long text:** labels use `tabLabel` (§3) so "Comunidad" fits a fifth of the pill. A label never wraps or
  truncates: it shrinks if it must, and for now follows the system font size up to 1.15 only (open, §16).
- **Keyboard:** the pill leaves while the keyboard is up (the search field on Palabras).

### "Pronto" screens

What a Pronto tab opens, the same for each:

- The tab's `ScreenHeader` title (the tab name), then a **sketch of the future screen**: plain shapes standing for it
  (Ligas: a division badge and a ranking of ten rows; Comunidad: a
  friends row and two match cards). It holds no text, reads no data and is never interactive.
- The sketch is drawn in Skia and **blurred** there (§12; no new library; Skia cannot blur ordinary views, so it is
  drawn, not built from components). It is drawn once: nothing on the screen animates.
- Over it, centered: a `surface` card at `elevation2` with the lock icon, "Pronto" in `title` and one `body` line saying
  what the tab will hold, in Lyra's voice (§8). No button and no date (a promise we might break).
- Screen readers skip the sketch and read the header, "Pronto" and the line.
- 🔒 Still binding from §14 Later: no gem, store or purchase prompt on these screens.
- When a feature is built, its tab simply stops being Pronto; nothing else about the bar changes.

## 14. Screens

Every screen is designed for: empty, loading, error, offline, long text, largest font, light and dark.

### Onboarding (guest first)

1. Welcome: a headline and one line, "Empezar", a sign-in link for returning learners, and Lyra peeking over a violet hill
   (redesigned 9 December 2026, direction A of Lars's sketches; see "Welcome" below).
2. Your language (learner's language) → what you want to learn (target language). Only available pairs are listed.
3. Level: "Empiezo de cero" / "Sé algo" (changes how new words are met, not where the pack starts).
4. Session size: 10 / 20 / 30 items (default 20), with an estimate in minutes from typical pace.
5. First session: 3 new words, each in three rounds, through Aprender, as a guest.
6. Results: the summary (§14, Session results). Then the offer to create an account to keep progress
   ("Guardar mi progreso"), which can be skipped. Guest events move to the account when it is created.

**Built 26 November 2026, as decided with Lars** (steps 1 and 3 to 6):

- The app opens on onboarding until it is finished. A phone that already had answers when onboarding arrived counts as
  finished and never sees it.
- One screen with four steps, each fading in: welcome (below), level (`ChoiceList`, "Empiezo de cero" already chosen),
  the groups to start with (§9, "Choosing the starting groups"; left out for a pack without groups)
  and session size (`SegmentedControl`, 20 already chosen, with the minutes at 15 seconds an item). A chevron
  `IconButton` and Android back go one step back; on the welcome, back leaves the app. Actions stay at the bottom and
  the content scrolls when it does not fit.
- **Welcome** (Lars, 9 December 2026; direction A of the sketches "Bienvenida, bocetos A y B"; its own layout, not `StepFrame`,
  because its buttons are not at the bottom). On `background`, light and dark, not a night screen. Top to bottom:
  a sky of three flat shapes cut by the screen's edges (a big `iconViolet` circle in the top left corner, a `star` moon, a
  `starLearning` planet on the right edge), the headline in `display` ("Palabras que no se escapan."), one line in
  `textMuted`, `primary` "Empezar" and `ghost` "Ya tengo cuenta", and at the bottom Lyra's head (`MascotSlot` `home`
  with `avatar`, pose `happy`) peeking over a hill, a circle of `iconViolet` 1.4 times the screen's width of which only the
  top arc shows. The sizes are the `welcome*` tokens in `src/ui/theme/layout.ts`. The three blocks (text, buttons, Lyra)
  arrive with `Arrive` (§6); the shapes and the hill are still. The shapes, the hill and Lyra are decoration and hidden
  from a screen reader, and do not take touches. The text and buttons scroll when the system font is large enough that
  they would not fit; the sky above them gives way.
- Each choice is saved as its step is passed, so a learner who closed the app halfway resumes with it: at the groups step,
  the size step, or, once the size was chosen, back in the first session.
- **First session:** an ordinary Aprender session of 6 items (8 with "Sé algo"), as a guest. Closing it (or Android back) returns to the
  size step; answers already given are kept. Its results have one button, "Seguir". Onboarding counts as finished as
  soon as those results show.
- **Account offer:** the Cuenta card ("Guardar mi progreso", with its terms and age checkbox and legal links) with
  `ghost` "Ahora no" at the bottom, which becomes `primary` "Listo" once signed in. Both, and Android back, go Home.
  Nothing before this step needs a connection. A build without Supabase settings skips the offer.
- **"Sé algo" takes the placement test** (Prueba de nivel, below; it replaced asking every new word before teaching it,
  27 November 2026), and its first session has 8 words instead of 6. A right guess among four is possible; the first
  review corrects it.
- Step 2 is skipped while there is one pair to learn: the level step says "Vas a aprender inglés." The picker comes with
  the second pair, together with filtering sessions, words, sky and stats by it.
- "Ya tengo cuenta" opens Cuenta, with its terms and age checkbox. Signing in there finishes onboarding.

### Prueba de nivel (decided and built 27 November 2026; on word groups since 28 November 2026)

> It replaces asking every new word before teaching it. The engine and data side is in `docs/ARCHITECTURE.md`
> ("Placement test"). Lars's decisions are at the end of this section. Not yet tried on the A22 5G.

**The idea.** "Sé algo" starts a short test. The result opens the word-group parts below the learner's level (§9). Their
words are not marked as known: each one comes back once, as a quick **check** mixed into ordinary sessions. A right check
counts as the word's first review. A wrong one turns it into a new word that gets taught. The learner skips what they
know without the app pretending they know everything below their level. Opened parts earn keys like any other.

**Flow in onboarding** (step 3, level):

1. "Empiezo de cero": nothing is opened by a test and nothing is checked.
2. "Sé algo" → **test intro**: one line ("Unas 20 palabras, unos 2 minutos.") and one tip, said plainly: "Si no la
   sabes, toca «No lo sé». Adivinar solo te pone donde no toca." `primary` "Empezar", `ghost` "Mejor empiezo de cero".
3. **The test**: about 20 items, one word per screen, in the Elige el significado layout (§14): the word in `wordHero`
   with its hint, four `AnswerTile`s and a fifth, quieter `ghost` "No lo sé" under them. **No `FeedbackSheet` and no
   right/wrong colors**: the tapped tile is acknowledged (a short press state) and the next word slides in, so the test
   is fast (about 5–6 s an item) and no mistake is held up in front of the learner. A wrong or "No lo sé" answer never opens the word's GameCard:
   nothing is taught during the test, which always runs to its end to measure the level. The `SessionHeader` shows progress
   only. Audio is not played by itself and the test does not need it, so it works with "Juegos de escucha" off.
4. **Result**: "Prueba terminada", how many parts were opened ("Hemos abierto 12 partes que parece que ya sabes.") and
   how many words will be checked ("… Así también ganas llaves."), then `primary` "Seguir" (to the starting groups,
   where the 3 free picks each open the next part beyond what the test opened). A result at the very beginning says so
   kindly and works like "Empiezo de cero". A later test that opens nothing new says that.
5. Leaving the test (back or close) before it ends returns to the level step with nothing placed. Answers already given
   stay stored (they are append-only) but place nothing.

The progress bar counts against the 24 words the test can ask at most, so it usually ends before it is full.

**In sessions** (after placement). Each item is one of three kinds: a due **review** (including words coming back for
their second day), a **new** word from an open part (taught on its GameCard first), or a **check** of a word in a part the
test opened.

- A check is Elige el significado with no GameCard before it, as "Sé algo" first asked every new word. With no card to
  play it, the word's recording plays once by itself as the check appears (§7; off with "Audio de palabras nuevas").
  Right: the usual feedback, and the word is now learned. Wrong: the answer is shown plainly, then the word's GameCard, then it comes back
  later in the session as a retry, like any new word missed (§14 Session).
- Checks take at most half of the slots reviews leave free; new words take the rest. When new words run out, checks
  fill the gap before reviews do.
- Checks start from the last part the test opened and move down towards the first, each part's words in teaching order.
  The edge of what the test measured is the least certain part, so it is checked first.
- **Self-correction:** once at least 8 words of a part were checked, if fewer than 60% were right, that part's remaining
  words stop being checks and are taught as new words. The test can be wrong; the checks fix it.

**The sky (🔒 a star never shows more than the data supports).**

- Test answers never light a star: they place the learner and nothing else (`docs/ARCHITECTURE.md` says why).
- A word waiting to be checked is **Nueva**, drawn as today. Word lists say "Por comprobar" in its state column instead
  of "Nueva". No new star style: a pending check is a word with no evidence yet.
- A right check makes the word **Aprendiendo** (FSRS has one review: stability ≈ 4 days, due in ≈ 5). It turns
  **Familiar** only when that review, about five days later, is answered right too. A placed learner's lower parts
  therefore light up lilac first and celeste a few days later, which is true.
- A wrong check: the word is taught and is **Aprendiendo**, like any new word missed on its first try.
- Lines join a part's stars in the order of their first rated answer (checks included, test answers ignored).

**Ajustes: "Nivel"** (a `secondary` button under the switches). It opens a screen of its own with one line ("La prueba
abre las partes que ya sabes. No cierra ninguna ni cambia lo que has estudiado.") and "Hacer la prueba". Choosing a
chapter and starting from the beginning are gone: opened parts are never closed.

**Home, once:** a learner who said "Sé algo" before the test existed sees a card under Aprender ("Nueva: prueba de
nivel") with "Hacer la prueba" and "Ahora no"; either answers it for good.

**Decided by Lars (27 November 2026):**

1. **Test answers do not feed FSRS**: they only place. They are stored as events with no rating (`docs/ARCHITECTURE.md`).
2. **Checks are mixed into sessions**, at most half of the slots reviews leave free; no separate "Comprobar" mode.
3. **Checks run from the highest part the test opened downwards.**
4. **Self-correction**: fewer than 60% right after 8 checks in a part → the rest of that part is taught. These
   numbers hold until real data says otherwise.
5. **"No lo sé" in the test**, and a wrong or "No lo sé" answer never shows the word's GameCard: it is a test, so it
   carries on to the end to measure the level. Nothing is taught during the test.
6. **No right/wrong during the test**, only the result at the end.
7. **Learners who already chose "Sé algo"** are offered the test once on Home ("Nueva: prueba de nivel").

### Start-up (cold start; asked by Lars, 30 November 2026)

**The native splash** (Lars, 8 December 2026; it replaced the night sky and star of 30 November): the icon's violet
(`iconViolet`, `#6F5CFF`) and nothing else, the same in both of the phone's modes. It holds no picture because Android 12
and later keep only a small circle of a splash icon, and Lars wants Lyra big from the first moment she is seen (9 December
2026). `tooling/native-art.test.ts` keeps `app.json` on `iconViolet`. The splash is native, so it does not follow Tema.
Only a release build shows it as it is, not Expo Go or a development build.

**The animation** (`SplashIntro`): from the first frame the app draws over everything the same violet with Lyra asleep,
a square of 432dp, or of 65% of the screen's width (or height) where that is less, so her Z's keep a margin to the screen's
edge (9 and 10 December 2026, seen on another phone). The art's own violet square is left out: the violet behind her is
the screen's, so no box shows around her while it fades. When the first screen is complete the native splash fades over `fast`, so she appears. Then Lars's
`assets/mascot/Lyra_Splash.json` plays once (its own length, 2.5 s): she sleeps, wakes, and ends as on the app icon. Then
it all fades away (`base`) to the screen underneath. With reduce motion nothing moves, it only fades. It takes every
touch until it is gone.

The app appears complete. The native splash stays until the first screen has everything it shows: on Home, every piece
has been read from the database (a piece that fails counts as answered, and shows what it shows when it fails); for
someone who has not started, the onboarding step is known. Nothing is seen popping in or pushing other things down.

It never hangs: 3 s after the fonts are ready the splash is let go whatever the state, the animation plays, and what is
underneath shows as it
loads (the loading line on the app's background, then Home's own loading states). If the database cannot be prepared,
the splash is let go at once, and the message can be read after the animation. Returning to Home is not part of this: it keeps what it showed and
changes only what is new.

### Home (Inicio)

From top: header (language switch (below, "Language menu"), `KeyChip` (§9, Making keys visible), `StreakChip`, `GemChip` when gems exist, avatar), Lyra with a line about the day,
the **Aprender** card (the one `primary` action: "Aprender · 12 nuevas · 8 repasos"), the **Repaso** row (count of weak
words, quiet), the **Contrarreloj** card (below, "Contrarreloj"), daily goal progress. Nothing else above the
fold. The Repaso row starts a Repaso of the whole pack's taught
words (§14, Session; decided 28 November 2026, built 29 November 2026).

**Aprender as the star of Home (decided with Lars, 30 November 2026; sketches "A3" and "A3 · Según el día"; built except
the middle tab and the swipe; the pulse not yet measured on the A22).** The Aprender card is the first thing the eye lands on without shouting: the only lit object on the screen,
one row tall. It replaces the layout above with, from top: header, Lyra, the **Aprender
card**, the daily goal line, then the Repaso and Contrarreloj tiles side by side. The tab bar sits under it all with
Inicio in the middle (§13).

- **Lyra** (decided by Lars, 3 December 2026; sketch "D · Lyra en el horizonte"; it replaced the constellation, which
  did not work for him on Home): on the night band, under the brand, the mascot (`mascotHome`, 260dp square that overlaps what is above and below it by `mascotHomeOverlap`, so it takes 200dp of room) as her head,
  centered, on a `primary` glow (`avatar`; the violet of the app icon; Lars's reference, 6 December 2026). The glow is
  an ambient haze (Lars's sketch 2, "Ambient Glow", 6 December 2026): 60% at the middle with no solid core, dissolving along
  a smootherstep curve to nothing at the square's edge;
  the head takes 72% of the square (187dp) and the glow is centered at 50% of its height, with that radius, so it fades to nothing at the top and bottom edges and is never cut, so her ears, the question mark and the lines of her notice are never cut, and her neck
  leaves through the
  bottom, solid down to 64% of the slot's height (her muzzle stays at full opacity, Lars, 6 December 2026) and fading to nothing at 84%, where the art ends. Lars's sketch 5 (6 December 2026) adds a rim light (a lilac `starLearning` copy of her silhouette,
  4% larger, blurred and drawn behind her at 75%) and an underlighting glow (`primary`, 55%, radius 30% of the square, centered at 78% of its height). Two drawing layers, not one: the glow, then the head masked only at the neck.
  Her place is the left of the band and her line is to her right (Lars, 6 December 2026, as at the start), in quotes (`home.lyra.said`), in the
  tagline's type (`body`, `textMuted`, no bubble); at large text (`stackedFontScale`) it goes under her. The rim light draws
  her silhouette without the effect layers, so the question mark gets no edge light. Her line
  follows the day and never repeats the card's counts or mentions a lost streak: new words waiting, "¿Aprendemos algo
  nuevo?"; only checks or reviews, "¿Repasamos un poco?"; goal reached, a short rotation ("Meta cumplida. Lo demás es extra."); right after a finished session she celebrates for 10 s (`duration.lyraCelebrates`) saying "¡Buen trabajo hoy!", then settles; after a session left before its end (Lars, 6 December 2026) she is `sad` for 8 s (`duration.lyraSad`) with a line from a short rotation ("Se hizo corto. Yo seguía por aquí."; wistful, never guilt, never a lost streak), then settles. Home tells the two apart from stored data: more rated answers today and a new row in `study_sessions` is a finished session, more answers and no new row is one left early; leaving before the first rated answer (or a Repaso or Contrarreloj session, whose answers are unrated) shows nothing; nothing due, "Todo al día.
  A descansar." No line while the counts load or if they fail. Until the art
  exists the placeholder star (§10) fills her slot; with the art she is curious, celebrating or asleep to match.
  Home no longer opens a group: Palabras (§14 Learn) is the way there.
- **The Aprender card** is one button, the whole card pressable, one row: what the session holds on the left and the
  "Empezar" pill on the right. `radiusXl`, at least 100dp tall, padding `s4` (`s5` on the left), `s3` between the two
  sides. What it looks like depends on the day (below).
  - **Left:** "Aprender" in `label` (on the lit card all text is full `onPrimary`: white at 85% on `primary` misses 4.5:1), then the count: the number in the `heroNumber` type token (§3)
    with its label beside it in `bodyStrong` ("**12** nuevas"), and the rest of the session under it in `label` ("y 8 repasos"). The big number counts the first kind the session holds, in the
    order new words, checks, reviews; the line under it lists the other kinds with the existing summary strings. Each
    kind's label is one translated string with the count as a placeholder (`"{{count}} nuevas"`), and the layout sets
    the number large wherever the placeholder falls, so a language that puts the number after the noun still works
    (principle 8).
  - **Right:** "Empezar" and the arrow icon in a 48dp `radiusPill` pill. It is a mark, not a second button: the card
    is the target.
  - **Press:** the press-down (§4: scale 0.97) and the primary `Button`'s feedback. A screen reader hears one button:
    "Empezar, 12 nuevas · 8 repasos". The rings and the glow are decoration.
  - **Large text:** the pill moves under the count, full width, when the two no longer fit side by side; the card grows
    in height. Nothing truncates.
- **The card through the day.** The emphasis follows what is true today and never pushes (principle 7). The first state
  that holds wins. While the counts load or if they fail, the card is calm (state 2's surface, no glow, no pulse),
  shows today's loading or failed line and is still the button.
  1. **Nothing due** (the next session would be empty): the card goes out. `surfaceSunken` with a 1dp `border`, not a
     button, no glow, no pulse: "Aprender" and "Nada pendiente por ahora." in `heading`, `textMuted`, then when the next
     reviews come back ("Mañana vuelven 9 repasos", derived from the cards' due dates, plural keys). The `NoNewWords`
     reason still shows under it when that is why. The **Repaso tile takes the light**: `primary` fill and glow, as the
     screen's one primary action. With no taught words there is no Repaso tile, and nothing is lit.
  2. **Daily goal reached, something still due:** the card calms down. `surface` with a 1dp `border`, no glow, no
     pulse: a `star` check and "Meta de hoy cumplida" in `label` `starText`, what is left in `heading` ("Quedan 6
     nuevas"; the first kind left, in the big count's order), "Si te apetece seguir" in `textMuted`, and an "Otra sesión" pill in `primarySoft`. Still the whole card
     is the button, read as "Otra sesión, Quedan 6 nuevas". The Contrarreloj tile gets a `primarySoft` fill and a 1dp `primary` border as a gentle invitation.
  3. **Something due, goal not reached:** the card is lit. `primary` fill, a 1dp inner line of `onPrimary` at 12%, a
     soft `primary` glow around it like the constellation's (a light, not an elevation, so it is allowed on the dark
     palette), the pill in `onPrimary` with `primaryPressed` text, and **the pulse** (below).
- **The pulse ("apretable"), lit state only:** two rings of 2dp `primaryText` leave the card's border and fade out, each
  over 2.4 s (`easeEnter`), half a period apart so one is always on its way: about 9dp outward on every side, 85% to 0%
  opacity. Reanimated on the UI thread (§6). It is ambient animation: it pauses when Inicio is not the screen in view
  (another tab, a screen over it, the app in the background), and a frame-time watchdog
  stops it, showing its still state, if the frame time goes over budget. With reduce motion: one still
  ring at 50%.

- **The goal line:** `GoalProgress` leaves the card and sits between it and the tiles as one compact row ("Meta: 14 de
  20", then the bar); at large text the bar goes under the label. Once the goal is reached it reads "Meta de hoy
  cumplida" as today, except under the calm card, which already says so: there it shows the count ("Meta: 20 de 20").
- **The tiles:** the Repaso row and the Contrarreloj card become two half-width `surface` tiles in one row (at least
  56dp tall, `radiusMd`, a title in `bodyStrong` and one `label` line in `textMuted`): "Repaso / 7 flojas" and
  "Contrarreloj / Récord: 23" (the record of the clock and format played
  last; its pitch while there is none). Each keeps its rules (left out until a word is
  taught; Contrarreloj muted under 10 taught words). At large text they stack.
- **Header:** the chips lose their pill background on Inicio (icon and count in `textMuted`, the flame and key keep
  their colors), so only the card is lit. Their 48dp targets stay.
- **What else Home shows** (the key notice, the placement offer, the pack size) moves under the tiles; the
  `NoNewWords` line stays under the Aprender card.


**The Repaso row (decided with Lars, 29 November 2026; a tile since 30 November 2026, above; the counting rule
stands):** under the Aprender card (the goal is inside that card), a
`surface` row with no primary color: "Repaso", a muted line and a chevron. The line counts the **weak words**, those in
Aprendiendo ("7 palabras flojas"); with none it says "Repasa tus palabras". The count describes the learner's words, not
the session: a Repaso asks the waiting words first, then these weak words (decided by Lars, 3 December 2026), then the
rest. The row is left out
until a word is taught.

**Night (27 November 2026; the horizon since 30 November 2026):** Lyra sits with no card on the night top of
Home, the horizon of §2, in both themes; the cards sit on the theme's page under it.

**Phase 5 Home** (25 November 2026): above the Aprender card, the constellation of the chapter you are working on (small,
live, "Capítulo 3 de 20" under it; pressing it opens the sky; since 28 November 2026 the part being studied, §9), and under it the Palabras, Estadísticas and Cuenta buttons. Nothing
shows in its place while it loads or when no words are installed.

**Phase 4 Home** (built 24 November 2026): the brand ("Lyra" in `display`, the tagline in `textMuted`), the Aprender card
(`title` "Aprender", what the next session holds, "12 nuevas · 2 repasos" or "Nada pendiente por ahora.", and the
primary "Empezar"), and the pack size as a caption. The counts are planned exactly as the session runner plans the
session and refresh whenever Home comes back into view. The constellation, streak, gems, daily goal and Repaso join it
when their features exist; until then they are left out, not shown empty.

**Racha y meta diaria (decided by Lars, 27 November 2026; brought forward from phase 8 for the closed test):**

- **Racha:** a day counts when the learner **finishes at least one session** that day: an Aprender session or "Otra
  sesión" whose last item was answered and whose results appeared (`docs/ARCHITECTURE.md`, Streak and daily goal). Leaving
  a session halfway keeps its answers but does not count the day; the placement test does not count. The streak is the
  run of counted days up to today, and it stays alive through today until today ends without a finished session. No
  freeze, no grace day, no repair.
- **Meta diaria:** how many study answers the learner wants to give each day, chosen in Ajustes (10, 20, 30 or 50; 20
  until changed). Every first-try answer of a session counts toward it, finished session or not; placement answers do not.
  The goal and the streak are independent: one short session keeps the streak, the goal asks for more if the learner
  wants it.
- **On Home:** the `StreakChip` sits at the end of the brand row, across from "Lyra", and opens Estadísticas. It appears
  once the learner has finished a first session, never before (no empty placeholder). Under the Aprender card,
  a `GoalProgress` shows today's answers against the goal ("Meta de hoy: 14 de 20"); once reached it reads "Meta de hoy
  cumplida" with a check in `star`, and the bar stays full (answers beyond the goal are not shown as more than 100%).
- **No loss on Home:** a broken streak shows "0" with the unlit flame, no message. Losing a streak is only ever
  mentioned on the results of the next finished session, and then kindly (§8).

### Language menu (decided with Lars, 1 December 2026; sketch "Menú de idiomas"; not built)

How the learner sees which language they are learning and changes it. Today there is one pack, so the menu shows it and
the languages still to come; choosing another language arrives with the second pair (Building it, below).

**The switch on Inicio.** Top left of the header, on the night band: a chip with the **flag** of the language being learned
and a small chevron pointing down. No language code and no name beside the flag (Lars: they make the header busy). The
chip is drawn like the header's quiet chips (`KeyChip` and `StreakChip` with `quiet`), at least 48dp in both directions
(🔒 `touchMin`), the flag 28×20dp with `radiusSm` corners. The keys, the streak and the avatar stay on the right of the
same row; "Lyra" and the tagline move to the line under it.

- A screen reader hears one button: "Idioma: inglés. Toca para cambiar de idioma." The flag is decoration; the name
  comes from the language's code (`languages.<code>`), never from the flag.
- Press: the press-down (§4) and the selection haptic, then the sheet opens.

**The flag is data.** A flag belongs to a country and a language does not, so the code never maps a language to a
country: each pack names the flag it shows (a key the app knows, like a group's `icon`). The en-es pack shows the **United
States flag**, because its recordings are US English (Lars, 1 December 2026). English is one target language with one
accent; there are no separate US and UK packs. Flags are public-domain designs drawn in Skia in `src/ui` (§12), simplified
to read at 28×20dp (the US flag: stripes and a plain blue canton, no stars at this size), the same in light and dark,
with a 1dp hairline around them so a white field still has an edge: `starlight` at 12% (`faint`) on the sky, `border` in
the sheet.

**The sheet.** Its own route over Inicio (`/languages`): the screen is see-through and fades in with the `scrim`, and the
sheet slides up on `springSoft`, like the feedback sheet (with reduce motion only the fade). `surface`, `radiusXl` top
corners, a grab handle in a 48dp band at the top. It closes with a drag down on that band (120dp, or a fast flick), a tap
on the scrim or Android back, and pressing the current language closes it too; closing fades the whole screen out.

- **Title** "¿Qué quieres aprender?" in `title` (it shrinks before it would split a word, as screen titles do), then "Desde español" in `textMuted` (the learner's language, from
  `languages.<code>` through a `{{language}}` placeholder), so a learner of another language reads their own.
- **Aprendiendo:** a `caption` label, then one row per language this learner has started, current first. A row is the
  flag at 40×28dp, the name in `bodyStrong`, and under it in `textMuted` what that language holds ("142 estrellas ·
  3 grupos", plural keys). The current one has a `primarySoft` fill, a 1dp `primary` border and a check in `primary`;
  its screen reader label adds "seleccionado". Today this is one row.
- **Próximamente:** a `caption` label, then one row per language planned for this learner's language. The flag is
  **blurred and greyed in Skia** (drawn once, nothing animates), the name in `textMuted`, and a "Pronto" chip
  (`surfaceSunken`, `caption`, `textMuted`) on the right. **No lock:** in Lyra a lock means a part that a key opens (§9),
  and a language never opens with a key. The rows cannot be pressed, and like the "Pronto" screens (§13) they promise no
  date and ask for nothing (no "Avísame"). A screen reader hears "Francés, pronto".
- **Which languages are "Pronto"** is content, not code: a list in `content/` per learner's language (target language
  code and flag), `content/upcoming-languages.json`, built into the app. Only languages we actually plan go on it; with
  an empty list the section is not shown. For Spanish speakers (Lars, 1 December 2026): portugués (Portugal's flag),
  francés, italiano and alemán, in that order.
- **Long text:** names and the line under them wrap and never truncate; rows grow. From `stackedFontScale` (as in
  Palabras) the "Pronto" chip goes under the name, so a name never splits. The sheet is at most 85% of the screen, and
  everything under the handle scrolls, title included, so every row can be reached at the largest text sizes.

**What belongs to a language** (decided by Lars, 1 December 2026). The **streak is the learner's**: sessions in any
language count toward the same days (as already built). **Everything else follows the chosen language:** Aprender and
Repaso, Contrarreloj and its records, keys and opened parts, the stars and the group screens, Palabras, the daily goal's
count (today's rated answers in that language) and the stats. Misiones is still open (§16).

**Building it.**

1. **Now:** the switch and the sheet, with the en-es row as the current language and the "Pronto" list. The flag key
   on the pack and the "Pronto" list in content come with it.
2. **With the second pair** (it needs `docs/ARCHITECTURE.md`, Pack distribution): pressing another started language
   makes it the current one, a local setting, and Inicio and the other tabs show that pack (the content fades as on a
   cold start's reveal; nothing reloads the app). A planned language becomes a row that can be chosen; choosing one for the
   first time downloads its pack and runs its start (§14 Onboarding: starting groups or the placement test). Offline,
   that row says it needs a connection the first time.

### Session (Aprender and Repaso)

**Between exercises** (3 December 2026): the exercise answered, or the new word's card, leaves to the left (`s7`, fading,
`easeExit`, 70% of `durationBase`) while the next arrives from the right (`s7`, `springSettle`); the two overlap. With
reduce motion both are a `durationFast` fade. The "Continuar" bar of a new word fades in and out.

- Aprender: due reviews first (capped, up to 60% of the session), then new words. The session size is a fixed item count
  (10 / 20 / 30). After the last item, "Otra sesión" offers more.
- Order (Lars, 7 December 2026): every session mixes the order of its words when it begins, so they are never learned
  by their place in a list. Which words it holds does not change; in Aprender, reviews, checks and new words each stay
  in their block, and checks, asked once per word, keep their order.
- Repaso: optional extra practice on the weakest words. If nothing qualifies, an empty state.
  **Decided by Lars (28 November 2026; built 29 November 2026; rules in `docs/ARCHITECTURE.md`, "Repaso"):**
  - Two ways in, one mode: "Repasar este grupo" on a group's screen (§9, built first) and Home's Repaso row (all the
    pack's taught words, built second; Home).
  - Only words already taught or checked; Repaso never introduces a word, so it has no GameCard introductions.
  - Up to 10 items: the words Aprender would ask today first, then the weak words (those in Aprendiendo; decided by
    Lars, 3 December 2026), then the rest, the longest unseen first within each, so "Repasar otra vez" rotates. Games
    are chosen as for reviews; mistakes come back as retries, as in Aprender.
  - A word Aprender would not ask today is practice only: it moves no star, earns nothing toward a key and does not
    count for today's goal. The learner is told this once, on the results, never during the session: the session itself
    looks and feels exactly like Aprender's reviews (same header, games, feedback and haptics).
  - Copy (es): the results' title "Repaso completo"; when any answer was practice only, one caption under the score,
    "Las palabras que aún no tocaban se practican sin contar para la meta ni las llaves."; the second button "Repasar
    otra vez" (instead of "Otra sesión"); the empty state "Nada que repasar" / "Cuando aprendas palabras, podrás
    repasarlas aquí.". The session header has no title, as in Aprender (a title there was dropped when building it, so
    the session looks exactly like Aprender's reviews).
  - With nothing brightened, the results show the part of the first word asked (a Repaso has no part being studied).
- Each item is shown through a game chosen by the session runner from the word's state; the learner doesn't pick games.
  The game registry (`src/features/games/registry.ts`) lists games in order of preference; each item gets the first game that serves
  its role (new, review or retry) and can show the word, and a round takes the following items that get the same game.
  Games after Word Match (decided by Lars, 24 November 2026): **Elige el significado** (a word, four meanings) and
  **Completa la frase** (the example with the word blanked, four words), both recognition and both for any language pair.
  Which game serves which item is in each game's section below; the registry's order is the order of preference.
  Escribe la palabra and Escucha y elige joined later (26 November 2026), and Escucha y escribe after them (decided
  and built 2 December 2026), then Elige la palabra (3 December 2026). Ordena la frase followed (decided 6 December 2026; built, phone check pending).
- New words are introduced on a GameCard (word, translation, audio, example) before their first game. A check of a
  word before the learner's start point shows it only after a wrong answer (§14, Prueba de nivel).
- **Mistakes:** the correct answer is shown plainly with audio. The word comes back later in the same session in an easier
  game. Only the first attempt is rated.
- No timer, ever visible during an Aprender or Repaso session. Speed never costs points there. The one timed mode is
  Contrarreloj (below), which the learner chooses and which never schedules a word (decided by Lars, 29 November 2026).
- Layout: `SessionHeader` at the top, the game in the middle, the answer area within thumb reach at the bottom,
  `FeedbackSheet` after each answer.

### Word Match (first game)

Pairs in two columns: words in the target language on one side, translations in the learner's language on the other (up
to 5 pairs per round; fewer when text is long or the font is large, so tiles never get cramped). Tap one, then its pair.
A correct pair pops (`springPop`), shows its check, then both tiles fly together and fade. A wrong pair shows X icons on
both tiles for 600 ms, a small shake (none with reduce motion), and both stay in play. Recognition game: it never earns
Easy.

Decided when building it (phase 4):

- **Rating:** each word sends its result when it is matched; it is correct only if it was not part of a wrong pair earlier
  in the round. A wrong pair counts against both words in it (cautious: they come back sooner, never later than they
  should). Response time is measured from the round's start or the previous match.
- **Matched tiles keep their space** after they fade, so nothing else on the board moves while the learner is aiming.
- **Rows, not two independent columns:** the board is laid out row by row (row *n* holds the *n*-th term and the *n*-th
  shuffled translation; a row is not a pair), and both tiles in a row share the row's height. When one answer wraps to
  more lines, its row grows and the two columns stay aligned.
- **Small rounds:** a round needs at least 3 pairs to be a choice. With fewer words left, other pack words fill it as
  unrated pairs (matched like any other, never stored).
- **Pairs per round:** 5; 4 when the system font scale is at least 1.25 or a text is longer than 24 characters; 3 at a
  font scale of 1.6 or more.
- **Hints:** a word that shares a term or translation with another word shows its pack `hint` on its tile, as
  "other (Los demás)". This is not a "hint used" for the rating.
- **New words** get their GameCard (word, translation, hint, example, both recordings, "Seguir") right before the round
  they first appear in. The word's recording plays once when its card appears (§7); everything else waits for a tap.
- **Session end:** the results screen (§14, "Session results"): what was gained, Lyra and her verdict,
  "Listo" and "Otra sesión" (renamed from "Seguir", 26 November 2026).

### Elige el significado (second game)

One word per round, in a calm layout: the word in `wordHero` with its hint under it and an `AudioButton` (never played
by itself, except in a quick check, §14 Prueba de nivel), then four `AnswerTile`s with translations, one right and three
from other pack words. Every pick-one screen (this game, Completa la frase, Elige la palabra, Escucha y elige, Elige
entre 4, the quick check and the placement test) lays its tiles out as a **2×2 grid** (decided by Lars, 3 December
2026): tiles in a row share a height, an odd last tile keeps its column's width, and from a system font scale of 1.3
they go one under the other. Tap one: the right tile pops (`springPop`, none with reduce motion) and shows its check; if
the tap was wrong, that tile shows its X and shakes as a wrong Word Match pair does (none with reduce motion), the other
tiles go dim, and the right tile is revealed. The `FeedbackSheet` then slides up with the word, its translation and
audio; "Seguir" ends the round. Recognition game: it never earns Easy.

- **Used for:** new words (right after their GameCard) and retries (the easier game after a mistake, §14 Session). Reviews
  go to Word Match until a harder game exists.
- **One try:** the first tap is the answer, rated like any first attempt; the wrong tile is not retried inside the round.
- **Options:** 4 when the pack gives enough other words, fewer otherwise. A distractor never shares a translation with
  the right answer, and no two options read the same, so there is exactly one right tile.
- **Text:** a translation list ("guardar / ahorrar") is one tile; tiles keep their fixed size in every state (§11).

### Completa la frase (third game)

One word per round: its example sentence with the word blanked out (`title` type, the blank is "_____" to the eye and
"espacio en blanco" to a screen reader), the example's translation under it as the clue (`textMuted`), and four terms as
`AnswerTile`s: the right one and three other pack words. Answering works exactly like Elige el significado (the first tap
is the answer; a wrong tap shows its X, the right tile is revealed, the rest dim; then the `FeedbackSheet`). After the
answer the blank fills in with the term (`primaryText`, or `wrong` after a mistake) and an `AudioButton` appears to listen
to the sentence. The sentence never plays before the answer, since it would say it. Recognition game: it never earns Easy.

- **Used for:** reviews of words whose example contains the term as written, as a whole word, ignoring case ("take" does
  not match "took"; 337 of the 391 words of the first pack qualify). The other reviews stay with Word Match, and a retry
  goes to Elige el significado.
- **Distractors:** the same rules as Elige el significado, plus no other word with the same term. They are shown as terms,
  so a distractor that is a synonym of the answer is excluded: the translation shown would fit it too.
- **Whole word** means not touching a letter or digit of any script, so it holds for any language pair.

### Elige la palabra (seventh game; decided by Lars, 3 December 2026; built, phone check pending)

One word per round: "¿Qué palabra es?", what the word means in the learner's language (`title`), and four terms as
`AnswerTile`s, named as on their own ("to know"). No translation, hint or recording is on screen before the answer.
Answering works like Elige el significado; the `FeedbackSheet` then shows the word, its translation and audio. A
recognition game: exercise type `definition-choose`, so it never earns Easy.

- **Used for:** reviews of words still being learned that have a definition, unless the word's latest answer was this
  game, so it takes turns with Completa la frase and Word Match. Never new words, retries or checks. Difficulty climbs
  word by word: there is no second mode in Aprender (decided by Lars, 3 December 2026).
- **Distractors:** the same rules as Completa la frase.
- **Definitions** are content (`definitions.txt` of a pack, in the learner's language). One never says the word or one of
  its translations, runs to at most 12 words and fits no other word offered. The first pack has 50 so far.

### Escribe la palabra (fourth game; decided by Lars, 26 November 2026)

One word per round: the first translation with the word's hint under it, and a text field for the system keyboard, with
autocorrect, suggestions and auto-capitalization off. A production game: exercise type `type-word`. "Comprobar" or the
keyboard's done key answers; the screen gives up room to the keyboard instead of hiding behind it.

- **Used for:** reviews of words that have left the learning phase (the card is in `review`). Never new words or retries.
  Only the two listening games (Escucha y elige, Escucha y escribe) come before it in the registry.
- **Checking** ignores case, extra spaces and apostrophe style, with the pack's target language for case rules.
  - Exact: correct.
  - **"Casi"** (one more try): one typo (a letter added, missing, changed or two swapped) in a word of 5 characters or
    more, or marks over Latin, Greek or Cyrillic letters that are missing or wrong, at any length. Right on the second
    try counts as correct with one hint (Hard); anything else is wrong (Again).
  - **Another pack word with the shown meaning:** "Correcto, pero buscamos otra palabra". The learner tries again with no
    penalty.
  - Anything else is wrong.
- **Hint:** "Escuchar" plays the word's recording and counts as a hint (Hard at most). No recording, no button.
- **"No lo sé"** is always there and counts as wrong.
- **Feedback:** the correct word with the letters the learner missed underlined (never color alone), what they typed,
  and the example sentence when the pack has one. The word's recording plays once by itself (an exception to §7 here:
  hearing it closes the loop from spelling to sound).
- A notice about a try ("Casi", "another word") scrolls into view: at large system fonts it appears below the
  keyboard (both typing games).
- The `FeedbackSheet` comes up at once and rides the keyboard down: the screen follows the keyboard frame by frame
  (`react-native-keyboard-controller`, approved by Lars, 30 November 2026).
- What the learner types is never stored.
- The layout must hold with the keyboard open on the A22 5G at the largest font size.

### Escucha y elige (fifth game; decided by Lars, 26 November 2026)

One word per round, heard and not shown: a large `AudioButton` in the middle and four `AnswerTile`s with translations,
one right and three from other pack words. Neither the term nor its hint is on screen before the answer. The recording
plays once when the round starts and again on each tap of the button, as often as the learner likes; replaying is not a
hint. Answering works like Elige el significado (the first tap is the answer); the `FeedbackSheet` then shows the word,
its translation and audio. A recognition game: exercise type `listen-choose`, so it never earns Easy. The button is 96dp
(`audioHero`), always filled with `primarySoft`.

- **Used for:** listening is harder than reading, so it only reviews words the learner has shown they can write: the
  card is in `review` and the word's last stored answer is a correct Escribe la palabra with no hint. The listening
  games come first in the registry. Never new words or retries. A word with no recording is never used.
  - So a well-known word alternates: written, then heard, then written again. A wrong answer here is rated like any
    other, and the word has to be written correctly again before it is heard again.
  - It shares those words with Escucha y escribe (below): a word gets this game unless its latest answer by ear was
    this one (then it is typed), so the two take turns, and a word heard for the first time is heard with options.
- **Distractors:** the same rules as Elige el significado, plus the meaning of a word that sounds like the one played is
  never an option ("here" never sits next to the translation of "hear"). Which words sound alike is data in the word
  pack, so it holds for any language pair.
- **"Ahora no puedo escuchar"** (`ghost`, always there): rates nothing and leaves listening out for the rest of the
  session. The word moves to the end of the session and comes back through Escribe la palabra, so a recording just
  heard is not written straight back.
- **Off in Ajustes:** with "Juegos de escucha" off, no session uses this game and its words stay with Escribe la
  palabra.

### Escucha y escribe (sixth game; decided by Lars, 2 December 2026; built, phone check pending)

Dictation, one word per round: the word is heard and not shown, and the learner types it. A production game: exercise
type `listen-type`, so a right answer with no hint earns Easy, like Escribe la palabra (hearing a word and spelling it is
production, `src/core/learning/types.ts`). It changes nothing in `src/core`.

The layout joins the two games it comes from: the large `AudioButton` of Escucha y elige (96dp, `audioHero`, filled with
`primarySoft`) where Escribe la palabra shows the translation, the prompt "Escribe lo que oyes." under it, then the same
text field (system keyboard; autocorrect, suggestions and auto-capitalization off), "Comprobar" and "No lo sé". Neither
the term, its hint nor its translation is on screen before the answer, except as said under "Sounds alike". The screen
follows the keyboard frame by frame, as in Escribe la palabra, and the layout must hold with the keyboard open on the
A22 5G at the largest font size.

- **Used for:** reviews only (never new words or retries), of the same words as Escucha y elige: the card is in
  `review`, the word has a recording, and its last stored answer is a correct Escribe la palabra with no hint. Of those,
  this game takes the words whose latest answer by ear was Escucha y elige; the others go to Escucha y elige (Lars chose
  taking turns over a ladder, 2 December 2026). So a well-known word goes: written, heard with options, written, heard
  and written, written, and so on. A wrong answer here is rated like any other, and the word has to be written
  correctly again before it is heard again.
  - "Latest answer by ear" is the word's latest study answer from a game that needs listening, read from events like
    `lastAnswer` (a new field of the word's progress, no migration). Which games need listening is what the registry
    says (`needsListening`), so the data layer never names a game.
  - In the registry it comes just before Escucha y elige, which takes the rest of the words ready to be heard.
- **Sound:** the recording plays once when the round starts and again on each tap of the button, as often as the
  learner likes; replaying is not a hint (Lars, 2 December 2026). It plays whatever "Audio de palabras nuevas" says,
  since the recording is the question (§7, as in Escucha y elige).
- **Checking:** exactly Escribe la palabra's rules (`typing/answer-check.ts`): case, spaces and apostrophe style
  ignored, the citation prefix ("to ") optional, and one **"Casi"** for one typo in a word of 5 characters or more or
  for missing or wrong marks. Right on the second try counts as correct with one hint (Hard); anything else is wrong
  (Again). "No lo sé" counts as wrong. There is no "Escuchar" hint here: the recording is the question.
- **Sounds alike:** typing a term the pack lists as sounding like the word (`soundsLike`, the data Escucha y elige
  already uses for its distractors) is not wrong: "Suena igual, pero buscamos otra palabra" and the learner tries again
  with no penalty, like "another pack word" in Escribe la palabra. When the pack lists a sound-alike for the word, its
  translation shows under the button from the start (`textMuted`), so the sound has one right answer; this is not a
  hint, since the meaning does not spell the word.
- **Feedback:** as in Escribe la palabra: the correct word with the letters the learner missed underlined (never color
  alone), what they typed, the translation, and the example sentence when the pack has one. The recording does not
  play again by itself (it was the question); the sheet has its `AudioButton`.
- **"Ahora no puedo escuchar"** (`ghost`, always there): rates nothing and leaves listening out for the rest of the
  session. The word moves to the end of the session and comes back through Escribe la palabra, as in Escucha y elige.
- **Off in Ajustes:** with "Juegos de escucha" off, no session uses this game and its words stay with Escribe la
  palabra.
- What the learner types is never stored, so the privacy policy does not change.
- **Copy (es):** the game's name "Escucha y escribe" (`exercise.listenType`); the prompt "Escribe lo que oyes."; the
  button's label for screen readers "Escuchar la palabra otra vez"; "Suena igual, pero buscamos otra palabra". The
  rest ("Comprobar", "No lo sé", "Casi", "Ahora no puedo escuchar", the feedback) is shared with the two games it joins.
- **Build:** one pull request: the `listen-type` folder (round, game definition, tests), the progress field and its
  query, the registry line, the Spanish strings, `CLAUDE.md`'s list of games, and screenshots from the A22 5G. The two
  typing games share one board: Escribe la palabra's state (`submitTyped`, `giveUp`, `hintsUsed`), field, buttons,
  keyboard following and feedback become one typing board that each game gives its prompt (the translation, or the
  `AudioButton`) and its alternatives with their notice. Never a copy of `type-word-board.tsx`.

### Ordena la frase (seventh game; decided by Lars, 6 December 2026; built, phone check pending)

Sentence building, one word per round: the word's example sentence in the target language, cut into shuffled tiles, to
be put back in order with the example's translation as the clue. It puts a known word back into a whole sentence, which
no other game does. A recognition game (the words are given, the learner only orders them): exercise type
`build-sentence`, so it never earns Easy. It changes nothing in `src/core`.

**Layout**, top to bottom:

- The example's translation in the learner's language (`title` type), the clue. Nothing in the target language is on
  screen before the first tap except the tiles.
- **The answer line:** where placed tiles go, left to right in reading order, wrapping onto more rows as needed. Before
  the first tap it shows one empty row with a dashed baseline (`border`), so the learner sees where tiles go. The
  sentence's closing punctuation (". ? !") sits fixed after the last slot; it is never a tile. Opening punctuation
  ("¿", "¡", for target languages that use it) sits fixed before the first slot.
- **The tile bank**, within thumb reach: the tiles, shuffled, wrapping onto rows. A placed tile leaves its outline
  behind as an empty slot (`surfaceSunken`, no text), so the bank never reflows while the learner is aiming (as matched
  tiles keep their space in Word Match).
- "Comprobar" (`primary`, full width) and "Pista" (`ghost`) at the bottom.

**Tiles** are a new shared component, `WordTile` (§11): `AnswerTile`'s look at word size, since an `AnswerTile` (64dp,
reserved icon slots on both sides) is too big for eight tiles in a row. `surface`, `radius.md`, `elevation1`, at least
48dp high and 48dp wide, the word in `bodyStrong`, never truncated (a long word makes a wide tile, and a tile wider than
the row wraps its text). Its states are `AnswerTile`'s (idle, pressed, correct, wrong, locked as selected), taken from
`AnswerTile`'s own state looks (`lookFor` in `src/ui/answer-tile.tsx`, shared, never copied), and 🔒 the
same rule holds: a tile never changes size with its state, so the check or X is a small badge on its top-right corner,
outside the text. A tile is one word as it is written in the example, with the punctuation that touches it ("Yes," is
one tile; "doesn't" is one tile).

- **Case is kept as written.** The first word keeps its capital, which gives a small clue. Lowering it would need rules
  per language (English "I", German nouns, names), and a game never branches on a language.
- **No distractor tiles** in the first version: every tile belongs in the sentence. Extra tiles may come later, from
  data, once the base game has been tried.

**Playing:**

- Tap a bank tile: it flies to the next free slot of the answer line (`duration.base`, ease-out, on the UI thread;
  with reduce motion it appears there at once). Tap a placed tile: it flies back to its outline in the bank, and the
  tiles after it on the line close the gap. At most eight tiles move, so the A22 holds 60 fps.
- "Comprobar" answers once every tile is on the line. Before that it stays enabled (§11, avoid disabled buttons) and a
  tap says "Coloca todas las palabras" under the line, rating nothing. Checking is never automatic, so the learner can
  fix the order first.
- **One try:** the first "Comprobar" is the answer, rated like any first attempt.
- **Checking** compares the text of the tiles in order, never which tile was tapped: two tiles that read the same ("the"
  twice) are interchangeable. Only the order written in the pack is right; sentences with more than one right order are
  never used (below).
- **"Pista"** (once per round): takes back any placed tiles after the longest right beginning of the line, places the
  next right tile and locks it (it cannot be tapped back). A right answer after it counts as correct with one hint (Hard).
  The button disappears once used, or when only one tile is left to place right (it would give the answer away).
- **Response time** runs from the round's start to "Comprobar". No clock is shown.

**Feedback:**

- **Right:** the tiles on the line pop one after another from left to right (`springPop`, 40 ms apart; all at once with
  reduce motion) and show the check of the session's answer feedback (§7, sound and haptic).
- **Wrong:** each tile in the wrong place shows its X (never color alone) and the line does its small shake (none with
  reduce motion). The right sentence appears under it, with the word being reviewed in `primaryText`.
- Then the `FeedbackSheet`, as in every game: the full sentence with the reviewed word in bold, its translation, the
  word and its translation, and the sentence's `AudioButton` with its slow version (the clips the pack already has).
  The sentence plays once by itself when "Audio de palabras nuevas" is on (§7, a courtesy); never before the answer,
  since it would say the order.
- A wrong answer comes back later in the session as a retry through Elige el significado, like every game.

**Accessibility:** a bank tile reads "Añadir: {{word}}" and a placed one "Quitar: {{word}}, posición {{n}} de {{total}}";
after each tap TalkBack announces the line so far. A locked tile reads "{{word}}, colocada con la pista". The layout must
hold on the A22 5G at the largest system font with 8 tiles: the bank and the line scroll inside the screen rather than
push "Comprobar" off it.

- **Used for:** reviews only (never new words or retries) of the words Completa la frase can show. The two take turns:
  this game takes a word whose latest stored answer is a correct Completa la frase; every other such review goes to
  Completa la frase. So a word goes: blank filled, sentence built, blank filled, and so on, and a wrong answer in
  either game sends it back to filling the blank. In the registry it comes just before Completa la frase. The rule reads
  `lastAnswer` from the word's progress and names Completa la frase through its definition (as Escucha y escribe names
  Escucha y elige), so no new field or query is needed.
- **Which sentences:** the example needs a translation, splits into 3 to 8 tiles (two tiles is no puzzle, more than
  eight crowds the A22), and the pack has checked it has **only one right order** ("Please stand here" / "Stand here,
  please" has two, so it is never used). Checking every example is a content task (`docs/ARCHITECTURE.md`, Example word
  order); an example nobody has checked is not used either, so the first pack needs that review before the game shows
  up at all. A word whose example fails any of these stays with Completa la frase.
- **Splitting** cuts the example at spaces. A pack whose target language does not write spaces between words gives the
  tiles of each example in its data instead (`docs/ARCHITECTURE.md`, Data); either way the game reads data, never a
  language code. Until such a pack exists, its examples simply split into fewer than 3 tiles and are not used.
- **Shuffling** never deals the tiles in the right order (compared by text).
- Events gain no field and nothing the learner builds is kept beyond the answer, so the privacy policy does not change.
- **Copy (es):** the game's name "Ordena la frase" (`exercise.buildSentence`; first choice, Lars may rename it before it
  ships); the prompt above the translation, "Ordena la frase:" (`textMuted`); "Coloca todas las palabras";
  "Comprobar" (shared with the typing games); "Pista"; the accessibility labels above. Every string goes through i18n,
  with `{{placeholders}}`.
- **Flight (built):** a tapped tile flies from where it was to its place (`duration.base`, `ease.enter`, on the UI thread;
  none with reduce motion), found by measuring the tile where it was last seen. The tiles after one that leaves the
  line slide over to close the gap. A right line pops from left to right and a wrong one shakes. The
  60 fps check on the A22 5G is still to do.
- **Build**, in three pull requests after this spec: (1) the pure round in `src/features/games/build-sentence/round.ts`
  (splitting, shuffling, checking, the hint, which words qualify), unit-tested; (2) the word-order data
  (`word-order.txt`, the build step, the column and its migration); (3) the board, the game definition, the registry
  line, the Spanish strings, `CLAUDE.md`'s list of games, and screenshots and a 60 fps check from the A22 5G. The first
  pack's review can land in pieces: only the checked examples are used, so a few dozen are enough to try (3) on the
  phone.

### Contrarreloj (timed practice; decided by Lars, 29 November 2026; built; the Recarga values are first guesses)

The one place in Lyra with a clock: short, intense runs where the learner answers as many words as they can, as fast as
they can. It is a **mode the learner chooses**, never part of Aprender or Repaso (§14 Session keeps "no timer" there), and
it is practice only: **no answer in it ever schedules a word** (`docs/ARCHITECTURE.md`, Contrarreloj). Later it is the
base of competitive play (league points, gems, friendly matches, bosses, §14 Later), so a run is designed now to be
scored the same way on any device and on the server.

**Way in.** A half-width tile on Inicio beside the Repaso one (§14 Home, "The tiles"; until 30 November 2026, a card of
its own with a stopwatch and a glow): "Contrarreloj" and one line, the record of the clock and format played last, or
"¿Cuántas palabras sabes en 60 segundos?" while there is none. It is never the screen's primary action. Like the Repaso
tile it is left out until a word is taught; with fewer than 10 taught words (words with at least one rated answer in the
current pack) it is muted, its line reads "Aprende 10 palabras para jugar.", and it opens nothing. It keeps the
plain tile look, with no identity of its own (decided by Lars, 30 November 2026).

**Before a run (`/contrarreloj`).** One screen, two choices and one primary action:

- **Reloj:** "60 segundos" or "Recarga" (a `SegmentedControl`, §11).
- **Formato:** "Sí o no", "Elige entre 4" or "Une las parejas", each a row with a one-line description and the personal
  record for that clock and format ("Récord: 34" in tabular figures, or "Sin récord" before the first run).
- "Jugar" (`primary`). The last clock and format chosen are remembered on the phone (a local setting, not synced).

**The run.** A paper or dark screen like any game (it follows the theme), with:

- **A start count** "3, 2, 1" in `wordHero` before the clock starts (each number `springPop`; a 160 ms fade with reduce
  motion). The words are planned during it, so the first one appears with no wait.
- **The clock:** a thin bar across the top that drains on the UI thread, with the seconds left beside it in tabular
  figures, both in `primary`. In the last 10 seconds the seconds grow from `bodyStrong` to `title` and the bar gives one
  soft pulse a second (none with reduce motion). No new color: `correct`, `wrong` and `hint` stay reserved for answers
  (§2). No ticking sound and no vibration per second. On the Recarga clock, time won or lost shows as a small "+2" or "−3" that
  floats from the bar and fades (`durationFast`; shown at once and faded with reduce motion).
- **The score:** right answers so far, top right in `title` with tabular figures. A run of right answers shows a small
  combo count under it ("×5") that pops at 5, 10 and 20; it is a feeling only and never changes the score.
- **A close button** (top left, labelled "Terminar"): ends the run at once and shows its results. Leaving the app (the
  home button, a call, the screen going off) also ends the run at that moment; coming back shows its results. A run is
  never paused, so a score always means the same thing. **A run ended early is not finished:** it sets no record, does
  not count for the streak or quests, and its results say so (decided when writing this; the same rule as a session left
  halfway).
- **Answers:** a right answer gets the usual correct feedback (§7 sound and haptic, check icon, `springPop`), kept to
  300 ms so the next word comes at once. A wrong answer shows the right one plainly (X on the chosen option, check on the
  right one) for 800 ms before moving on; that pause is the only cost of a guess. No `FeedbackSheet`, no audio playing by
  itself, no GameCard, and no hint.
- **Words** come from the taught words of the current pack (all groups), shuffled by the run's seed; every word is asked
  once before any word is asked again. Distractors follow the rules of Elige el significado (same part of speech first,
  never a translation that is also right, no two options that read the same).

**Formats** (all recognition; more may come later, each with its own exercise type):

- **Sí o no** (`contrarreloj-yes-no`): a word in `wordHero` and one translation under it; is it right? Swipe the card
  right for "Sí" or left for "No" (it follows the finger and flies off; at 60 fps, Gesture Handler and Reanimated), or tap
  one of two large buttons at the bottom ("No" with the X icon, "Sí" with the check; each at least 48dp and half the
  width). Half the cards, by the seed, show a right translation; a wrong one is a distractor as above.
- **Elige entre 4** (`contrarreloj-choose`): Elige el significado against the clock: the word and four `AnswerTile`s,
  the first tap is the answer.
- **Une las parejas** (`contrarreloj-match`): Word Match against the clock: 5 pairs (fewer with long text or a large font,
  as in Word Match); when the board is cleared the next one slides in. Each word counts once: right if it was matched
  without being part of a wrong pair first. Words still on the board when time runs out store nothing.

**Clocks:**

- **60 segundos:** a fixed minute. The score is the right answers in it.
- **Recarga:** starts at 30 seconds and never holds more than 60. A right answer adds time, a wrong one takes some away,
  and the run ends at 0; the score is the right answers. First values, to tune on the A22: Sí o no +1 s / −3 s; Elige
  entre 4 +2 s / −3 s; Une las parejas +2 s per word matched cleanly / −1 s per word matched after being in a wrong pair
  (so one wrong pair costs up to 2 s). The time changes when the answer is stored, which in Une las parejas is when the
  word is matched. A wrong answer that empties the clock still gets its pause, with the right translation on screen,
  before the results.

**Results.** A night screen (§2) with one centered block, like the session results were before 2 December 2026 but with no constellation (nothing
brightens): "Contrarreloj" as a `label` in `starText`, the score as a big number ("34" in `wordHero`, "palabras" under it,
read as one sentence), then one pill: "Nuevo récord" (`starText`, `springPop`) when it beats the record for that clock and
format, or "Récord: 41" otherwise. Under it, the streak block of the session results (a finished run counts for the
streak) and any quest it completed. A run ended early shows its score with no record pill and no streak block, and one
`caption`: "Partida sin terminar: no cuenta para el récord ni la racha.". Buttons: "Listo" and "Otra vez" (same clock and format, a new seed). Milestone
haptics follow §7: one "session complete" haptic, and a new record never adds a second one.

**Copy (es, first version, reviewed with the rest before the closed test):** card "Contrarreloj" / "¿Cuántas palabras
sabes en 60 segundos?" / locked "Aprende 10 palabras para jugar."; setup "Reloj", "60 segundos", "Recarga", "Formato",
"Sí o no" ("¿Es la traducción correcta?"), "Elige entre 4" ("Una palabra, cuatro significados."), "Une las parejas"
("Palabras con sus traducciones."), "Récord: {{count}}", "Sin récord", "Jugar", for the Recarga clock "Acierta para ganar tiempo. ¿Cuánto aguantas?"; run "Terminar", "Sí", "No";
results "Contrarreloj", "palabras", "Partida sin terminar: no cuenta para el récord ni la racha.", "Nuevo récord", "Récord: {{count}}", "Listo", "Otra vez". The word detail's history
names the formats "Contrarreloj · Sí o no" and so on.

**Accessibility.** The clock is the point of the mode, so it cannot be turned off (an essential time limit); Aprender and
Repaso stay untimed for anyone who needs that. Everything else holds: 48dp targets, the system font (fewer pairs, tiles
that keep their size), reduce motion (no fly-off, no float, fades instead), the two buttons always there beside the swipe,
and every answer seen as well as heard and felt. With a screen reader on, each new card is announced (the word, and in Sí o no its translation), since focus stays on the
answers; and the seconds left are announced every 10
seconds and in the last 5, never every second.

### Ajustes (settings)

*Merged into Perfil (§14 Profile, "Redesign: one Perfil", built 2 December 2026): there is no Ajustes screen now. The rows
below keep their behavior and live in Perfil's "Estudio" and "Apariencia y sonido" groups; this section stays as their
reference.*

Reached from Perfil (§13; until 29 November 2026, a button on Home). A `ScreenHeader` ("Ajustes"), one card of
`SwitchRow`s, all on until changed, then "Nivel" (§14, Prueba de nivel) and the `ghost` "Créditos" button under it:

- **Juegos de escucha:** whether sessions use games that need to hear a recording.
- **Sonidos:** the sounds of §7 (added 27 November 2026).
- **Vibración:** the haptics of §7.
- **Audio de palabras nuevas:** whether a new word's recording plays by itself on its GameCard, and a checked word's
  when its quick check appears (§7).

Built 26 November 2026. These are choices for this phone only. The rest of the Profile settings (§14, Profile) joins this screen when its
feature exists; nothing is shown before it does.

**Tema (asked and approved by Lars, 29 November 2026):** a card between "Recordatorio" and the switches, titled "Tema",
with one `caption` line ("La constelación y los resultados son siempre de noche.") and a `SegmentedControl` of Automático, Claro and Oscuro. Automático
follows the phone and is chosen until the learner changes it. A change applies at once to the whole app, the keyboard and
system dialogs included; night screens stay night, and Home shows its horizon in the theme chosen (§2). It is a choice for this
phone only. The splash screen (§14, Start-up) and the loading line before the app is ready still follow the phone.

**Meta diaria (decided by Lars, 27 November 2026):** a card above the switches, titled "Meta diaria", with one `caption`
line ("Respuestas al día") and a `SegmentedControl` of 10, 20, 30 and 50; 20 is chosen until the learner changes it. A
change applies at once, today included: today's answers are compared with the new goal, so lowering it can complete
today and raising it can reopen it. Like the switches, it is a choice for this phone only (`local_settings`): a restored
phone starts at 20 again. Each segment reads as "20 respuestas al día" to a screen reader.

**Recordatorio diario (decided by Lars, 27 November 2026):** a card under "Meta diaria", titled "Recordatorio":

- A `SwitchRow` "Recordatorio diario" ("Un aviso al día, si aún no has estudiado."). It is **off** until the learner
  accepts it, since it needs the system's permission. Turning it on asks for that permission.
- While on, "Hora" with a `SegmentedControl` of "Automática" and "Elegir". Automática says the time it works out under
  it in `caption` ("Suena hacia las 19:45, cuando sueles estudiar"; "Suena hacia las 20:00" before there is enough to
  learn from). Elegir shows a `TimeStepper` (§11).
- **Permission refused:** the switch goes back to off and a line says "Las notificaciones están desactivadas para
  Lyra." with a `ghost` "Abrir ajustes del teléfono". Nothing is asked again by itself. The same shows if the permission
  is taken away later in the phone's settings: the switch never reads on while nothing can sound.
- These are choices for this phone only.

### Constelación (removed 2 December 2026)

It was a night screen with one star per group, reached from Home. Palabras (§14 Learn) is the map of the groups now.

### Session results

**Up to three screens in a row (decided with Lars, 2 December 2026; sketches "1. Racha" and "2. Resumen"):** the streak,
the missions and the summary. The first two only come when there is something to say; the last always does.

**1. The streak screen.** Only on the **first finished session of a local day** (`DayResult.firstOfDay`: no
`study_sessions` row of that date before it; onboarding's first session included). Later sessions the same day go
straight on. A night screen (§2) that fades in over the games:

- The streak's **flame** on a 240dp canvas, drawn in Skia (`StreakFlame`), alive: it flickers (a slow scale of 3.5% on a
  2.6 s loop). It grows with the streak (`flameLevel`, `FLAME_FROM` in `src/core/stats`): **1 to 6 days** one flame (the
  first days smaller: 62% on day 1 to 2 and 82% to day 6); **7 to 29** with sparks rising and fading from it; **30 to
  99** and a thin halo ring pulsing; **100 or more** a second small flame at its left and a second, wider ring. On a
  **milestone** (7, 30, 100, 365) sparks also burst out from its heart once as the screen appears.
- **Lyra's head** (`MascotSlot` `lg`, `avatar`) at the flame's lower right (decided with Lars, 8 December 2026; sketch "A ·
  La llama y Lyra al lado"; built, OK on the A22). The flame stays the centerpiece. Her pose follows the day
  (`STREAK_POSE`): `curious` on a first day, `celebrating` on a milestone, `happy` otherwise, a restart included (§10:
  never sad at the learner).
- Under it the **days**, big (`wordHero`), and "días de racha" in `heading`. The day before shows first and today's count
  pops in (`springPop`) 0.7 s later; on day 1 there is nothing to count. The week's `WeekStrip` (§11) under that.
- A line under the week, in quotes as something she says, for what has one of its own: a first day, a restart (naming
  the best streak) or a milestone (copy §8). An ordinary day has none: the number says it. Neutral, never guilt (§1, principle 7): no loss is
  ever shown here, only a day that counts.
- **The reminder offer** (below) sits under the week, once. "Seguir" is the one `primary` button, pinned at the bottom.
- Reduce motion: one still flame, no sparks, the final count at once. The flame and sparks are ambient animation (§6):
  they stop and show the still flame if frames average over 22 ms (the shared watchdog), as she does. The only haptic is
  the existing "session complete" one, or "milestone" on a milestone day (§7).
- A screen reader hears one sentence: "Racha de 4 días. Esta semana: lunes, martes, miércoles, jueves".

**2. The missions screen.** Whenever the session **completed** a daily or weekly quest or unlocked an achievement (the
`Completed` of §14 Misiones, worked out with the sky before the results appear, waiting at most 1.5 s), in any session, not
only the first of the day, since a quest can be completed by a later one. So the results do not wait for the whole
history, its cards are worked out in the background once per run of the app, from Home or the session, a few answers
at a time between frames (`warmQuestHistory`), and the calculation reuses them. A night screen:

- A **medal** 160dp (`CompletionMedal`) draws itself once: a gold ring, then a check for quests or a four-pointed gold star
  when an achievement was unlocked, then a few sparks. With reduce motion it is the finished medal.
- A `title` heading by what was completed: "Misión cumplida" / "Misiones cumplidas", "Logro desbloqueado" / "Logros
  desbloqueados", or "Misiones y logros" when both.
- One card for each (`surface`, `radiusLg`): its kind in `caption` `starText` ("Misión diaria", "Misión semanal", "Logro")
  and its title in `bodyStrong`. They come in one after another (140 ms apart, after the medal has drawn). **A day's quest
  also has its bar** ("15 / 20" with a `ProgressBar`): it shows how far the quest was when the session began and fills to
  complete 0.45 s after its card has come in, the count going with it (at once with reduce motion). A week's quest and an
  achievement have no bar. Progress that did not complete anything is not shown here.
- "Seguir", pinned. Nothing completed, no screen.

**3. The summary (redesigned with Lars, 8 December 2026; sketch "D · Mezcla"; built, phone check pending).** A night
screen (§2), **always**, with the buttons pinned at the bottom. It replaces the page with tiles and the part's
constellation (2 December 2026): the constellation is not on the results any more. From the top, leaving out what is zero
or absent (the day's goal is not repeated here, and when reviews come back is not shown):

- The session's name in `label` ("Sesión completa", "Repaso completo"), and a Repaso's practice note under it.
- **The gain, giant:** "+5" in `giantNumber` with Lyra's head (`MascotSlot` `lg`, `avatar`) just past its lower right corner so she barely covers it,
  and what it counts right under the number in `heading`: the new words, or the words that moved up when none are new. With neither, she is alone.
- **Her verdict** as the heading in `display` (gold, `starText`, when every first attempt was right), and one of three
  lines in quotes. A key earned: "¡Llave nueva!",
  celebrating. Every first attempt right: "¡Impecable!", surprised. Under 60% right: "¡Buen esfuerzo!", curious, never
  sad (§10). Anything else: "¡Bien hecho!", celebrating. With fewer than 3 words, flawless and tough are not judged.
- **Stat cards** right under her line (the block is centered, not pushed down to the buttons), side by side, one under the other at large text: a name on a band of the card's color and its number.
  "Aciertos" first (`correct`: the share of words right at the first attempt, rounded down, so 100% means none missed;
  asked by Lars, 8 December 2026), then "Subieron" (`familiarText`, only when the new words took the giant number: what it shows is never repeated as a card) and "Llave" (`starText`, "8/20": the part the session brightened
  most, or the one being studied when that ties; left out when it is finished or can earn none). Under them, when today's
  right answers have not counted yet, the line of §9, "Why a key has not come".
- **A key**, when the session earned one: the card of "Spending a key" (§9) with "Elegir qué abrir".
- The reminder offer when no streak screen carried it.
- **Buttons**, pinned in a row, **large** (64dp, `bodyStrong` type, the colors unchanged): "Otra sesión" (`secondary`;
  "Repasar otra vez" after a Repaso) and "Listo" (`primary`); a guided session (onboarding's first) has one, "Seguir".
- No score ("7 de 10"), no streak block and no week strip: the streak has its screen. The summary scrolls above its
  buttons at large text.

**Contrarreloj's results** keep the single centered block they had (a night screen, §14 Contrarreloj, with its streak block
and pills): this redesign does not touch them.

**The reminder offer (decided by Lars, 27 November 2026; placed under the week of the streak screen, 2 December 2026):** on
the results of the first finished session after the reminder exists (onboarding's first session included), a card:
"¿Te recuerdo cada día?" in `bodyStrong`, one `caption` line ("Un aviso a la hora en que sueles estudiar. Puedes cambiarlo
en Ajustes."), a `secondary` "Sí, recuérdame" and a `ghost` "Ahora no". Yes asks the system's permission and turns the
reminder on if it is granted. Either answer, or leaving the results, ends the offer for good: it is shown once, never
again, and not at all to someone who already turned the reminder on in Ajustes. It is on the streak screen when there is
one, else on the summary.

### Learn

> **Redesign (11 December 2026, built; design/REDESIGN-2026-12.md):** Palabras is now Lyra with a line in a bubble, the title
> with the number of words, the search, and **a row per topic** (icon tile, name, words, percent learned with a bar,
> chevron) instead of the path below. The part-by-part view stays inside the group screen. The sections below describe the
> earlier path and are kept for the group screen and the word list until they are rewritten.

The sky (all packs and chapters, by category color), a pack view with its chapters, the word list (virtualized, filter by
state, search), and the word detail: word, translation, audio, example with audio, state badge, next review date, history of
answers (date, exercise type, right or wrong).

**Phase 5 Learn ("Palabras", built 25 November 2026; the sky and the pack and chapter view join it with the
constellation):** the Palabras tab (§13; until 29 November 2026, a button on Home). A title with the
word count, a `SearchField`, the `FilterChips` (Todas, Nuevas, Aprendiendo, Familiares, Dominadas) and the virtualized
list: each row (`ListRow`) shows the term, its translations and a `StateBadge`, with "Para repasar" under it when a
review is waiting. Searching matches the term and every translation, ignoring case and accents. Empty states: no words
installed, and no word matching (with "Quitar filtros"). A row opens the word's detail: the `GameCard` (word,
translation, hint, example, both recordings), the `StateBadge` with when the word is next due ("Toca repasarla ahora" or
"Próximo repaso: 12 dic", "Aún no la has estudiado" for a new word), and the history of its latest 30 answers (date, the
game's name, and "Acierto" or "Fallo" with a check or an X). A game this version does not know shows its stored id. From a system font scale of 1.3 the badge sits under the words instead of beside them, so no word is split.

**Palabras as a path (decided with Lars, 8 December 2026; replaces the grid of tiles of 1 December 2026).** Lars's
reference: a single column of wide cards on a vertical line, each led by a blob of color with the group's icon. The grid
read as a wall of squares; a column reads as a way forward, fits long names and large text without a second layout, and
is virtualized. The learner still comes here mostly to look a word up, so search stays pinned.

- **Top to bottom:** a night band with the learned count, then the `SearchField` with the filter button beside
  it, then the path. Scrolling the path slides the band up out of sight (a transform on the UI thread, never a height
  animated per frame) and the search stays pinned under the status bar; scrolling back down brings it back. While a
  search or a filter is on, the band stays out of sight.
- **The band:** `sky` in both modes, a few stars (`StarField`), a shallow curved bottom edge and, centered, "Tu progreso", a large percentage with ten bars (one filled in `star` per tenth reached) and
  "128 de 597 palabras" (Lars, 8 December 2026, sketch A, after the first version with only a count read as off balance;
  it replaces the same day's "no percentage" decision). Learned means right on two different days, as for keys, so none
  of it goes down. The percentage is rounded down, so 100% means every word, and under 1% with something learned reads
  "<1 %". No level (the pack's words have no CEFR level). A screen reader hears one sentence: "Tu progreso: 21 %. 128 de
  597 palabras". Lyra is not here (Lars, 8 December 2026):
  her animation did not fit the A22's frame time on this screen, and the scroll stuttered a little in a release build.
- **One path, in the pack's order** (decided by Lars, 8 December 2026; the sections *Estudiando* and *Por abrir* are
  gone). A thin vertical line in `border` runs down the left; each group has a node on it, level with its card.
- **The node is a star** of the group's category `fill`, drawn as §9 draws a word's star at the group's level: no word
  studied → Nueva (a dim outline); at least one studied → Aprendiendo; half or more of its words Familiar or better →
  Familiar; every word Dominada → Dominada; one step dimmer while any of its words is due. It is derived from the words'
  states now, so it goes down when they are forgotten (🔒 principle 1). The card carries the label; the node is hidden
  from screen readers.
- **A card:** `surface`, elevation 1, radius `xl`, at least 88dp tall, the whole card pressable (`PressDown`), opening
  the group's screen (§9, Inside a group). At its left edge, a blob 88dp wide with a soft curved right edge and a fainter
  echo of that edge, filled with the category's **blob gradient** (§2), a few faint points of light on it (round, never
  the four-pointed star that means a word; placed by hand so none touch, and still) and the group's icon in `onBlob`.
  On a started group the echo pulses outward from under the blob (Lars, 8 December 2026). The echo is a drawing of its
  own that the pulse only slides, never redraws, so it has no frame watchdog and does not stop on a slow second (it still
  did on the A22 in a release build when it had one). Then the name (up to three lines, never cut
  inside a word), with "23 de 40" under it once started. At the right, one short pill per part, filled with the
  category's `fill` for an open part and `border` for a closed one, with "Para repasar: 3" above them when words are due.
- **A completed group** (every word learned, "78 de 78"; Lars, 8 December 2026): the card keeps its own color and words
  on the left, like every other card, and fades smoothly into `star` over its right part, with six `starlight` sparkles
  there that twinkle, placed by hand so none touch (the one place a four-pointed shape is only decoration), and the pills
  in `onTile`. A faint white glint crosses the whole card from left to right for 1.8 s every few seconds, and four more
  sparkles twinkle on the blob, which drops its points of light: ambient motion (§6), paused out of view, off with reduce
  motion. All of it is drawn once and only moved or faded (the sparkles in two sets that take turns), with no frame
  watchdog, which cut the glint mid-card on the A22. Learned is never lost for this count, so a card stays gold; its node on the path still shows what has since
  been forgotten.
- **A started group where a key or a free pick can open another part** shows a gold key on a small `onTile` disc before the
  pills (Lars, 8 December 2026). A screen reader hears "Se puede abrir otra parte".
- **A group with no open part and no studied word** has its blob in `surfaceSunken` with the icon as an outline in the
  category color and no stars, the name in `textMuted`, no number, and "Abrir" with a key under the name only while the
  learner holds a key or a free pick. **A group with studied words counts as started** (decided by Lars, 1 December
  2026), even with no part open.
- **Word counts (asked for by Lars, 1 December 2026):** a started card is the one place that shows a group's size; §9's
  rule holds everywhere else. The band's total is the pack's, the other place a size shows.
- **Searching and filtering** are as before: text in the field or any chip but *Todas* covers the path with the word
  list (virtualized `ListRow`s, each naming its group), and clearing them brings the path back where it was. The filter
  button shows that a filter is on by its filled icon and its screen reader label, not by color alone.
- 🔒 **A word of a closed part never studied is never listed** (decided by Lars, 1 December 2026), neither by a search nor
  by a filter. A studied one is always listed, since it is still reviewed.
  When only such words match, or some do, one line says "También hay coincidencias en partes cerradas.", naming none.
- **A screen reader** hears one button per card: "Comida y bebida. 23 de 40 aprendidas. 1 de 1 partes abiertas. 3 para
  repasar". Blob, icon, stars, node and pills are hidden from it.
- **Large text:** the card grows with its content; nothing else changes.
- A pack without groups keeps the word list as it is today, under the band.
- Nothing animates beyond the press, the band's slide, a started blob's echo and a completed card's glint and sparkles. **To check on the A22 (release build):** the first frame, the
  tab swipe into it and scrolling the path, with two small canvases per card (blob and node) in a virtualized list.


**The data:** each topic has a `color` (a category color key, §2) and an `icon` (a group icon key, §5). Both belong to the
topic, not to a language pair, so they live in one language-agnostic content file (`content/topics.json`) that `npm run build:pack` writes into
the pack's `groups`. A pack or app version without them, or with an unknown key, uses `cocoa` and a plain circle. A new
pack version never moves a word or re-cuts a part (§9).

| Topic id | Title in the first pack | Color | Icon key and drawing |
| --- | --- | --- | --- |
| `people` | Personas y familia | `violet` | `people`: two figures |
| `body` | Cuerpo y salud | `coral` | `heart` |
| `home` | Casa | `amber` | `house` |
| `food` | Comida y bebida | `coral` | `apple` |
| `clothes` | Ropa | `magenta` | `shirt`: a T-shirt |
| `money-work` | Dinero y trabajo | `teal` | `coin` |
| `school` | Escuela y estudio | `sky` | `book`: an open book |
| `talk` | Hablar y preguntar | `magenta` | `bubble`: a speech bubble |
| `mind` | Mente y emociones | `violet` | `bulb`: a light bulb |
| `time` | Tiempo | `amber` | `clock` |
| `places` | Lugares y viajes | `sky` | `pin`: a map pin |
| `nature` | Naturaleza y animales | `lime` | `leaf` |
| `weather` | Clima | `sky` | `cloud`: a cloud and a round sun |
| `arts` | Arte, juegos y ocio | `magenta` | `note`: a music note |
| `colors` | Colores y formas | `lime` | `shapes`: a circle, a square and a triangle |
| `where` | Dónde | `teal` | `target`: an arrow into a box |
| `when` | Cuándo | `cocoa` | `calendar` |
| `connectors` | Conectores y palabras comodín | `cocoa` | `link`: two linked rings |
| `adjectives` | Adjetivos | `lime` | `sizes`: a small and a large circle |
| `verbs` | Verbos | `amber` | `bolt`: a lightning bolt |

**Word states (🔒 defined once, `src/core/learning/word-state.ts`):** Nueva (never answered); Aprendiendo (a card still in
its learning steps or being relearned, or reviewed with a stability under 7 days); Familiar (stability from 7 days);
Dominada (stability from 60 days). With the scheduler as it is, a word answered right each time it falls due is Familiar
after two reviews and Dominada after four. A forgotten word falls back to Aprendiendo while it is relearned. Stability is
the days until the chance of recalling the word falls to 90%.

**Stats (built 25 November 2026, redesigned 8 December 2026):** reached from an "Estadísticas" button in Perfil, or the
streak on Home (§13). Cards, top to bottom, each derived from review events and cards (never stored):

- **Racha:** the current streak, large, and the best one under it, by the learner's local date, with the same rule as
  Home's `StreakChip` (Home, "Racha y meta diaria": a day counts when a session was finished). The flame is lit while a
  streak is alive. No loss copy (🔒 principle 7).
- **Esta semana:** every answer of this week, a bar per day from Monday against the week's busiest day, and the total. It
  shows effort, not the streak. A screen reader hears the total, not seven bars.
- **Two figures side by side**, stacking at large text: *Aciertos* (right answers over all answers; only the first attempt at a word in a session is stored, so
  these are first tries) and *Recuerdo* (retention: of the answers to a word already seen before, how many were right; a
  first meeting is left out because it cannot be remembered). A figure with nothing to divide shows "—", never 0 %.
- **Tus palabras:** the words the learner knows (Familiar and Dominada, as in Perfil), large, a bar of the whole pack in
  the state colors, and how many words are in each state (§9), most known first, with the `StateBadge`.

With no answers yet, only an invitation to start a session and the word card show. The 12-week activity calendar was
removed on 8 December 2026.

### Profile (from the Home avatar)

Stats (words by state, accuracy, retention, this week's answers, best streak), settings (session size, theme,
sounds, haptics, notifications, interface language), account. Stats are derived from events and say so where it matters.

**Built with the tab bar (29 November 2026):** Perfil opens from the avatar beside Home's brand: a `ScreenHeader` and
three `secondary` buttons, Estadísticas, Cuenta and Ajustes (Créditos stays inside Ajustes). Replaced on 2 December 2026 by the one Perfil below.

**Redesign: one Perfil (decided by Lars, 1 December 2026; sketch "Perfil de Lyra"; built 2 December 2026, simulator only).** Perfil and Ajustes become
one screen, because three flat buttons and a separate list of cards read as a form, not as the learner's place. Ajustes
(below) is not a route any more; its rows are here with the same behavior.

- **Header, a night band.** `ScreenHeader`-style back button over Home's horizon gradient (§2), the same in both themes
  (a night screen). Centered: the **avatar** (104dp, a 2dp `star` ring 4dp outside it, a 32dp `primary` edit badge with a
  pencil on its lower right corner), the **name** in `title` (or `display` shrinking like screen titles, §3) and one `caption` line, "Aprendiendo
  inglés desde diciembre de 2026" (the target language's name from data, never written in code; the month of the first
  recorded event, derived, and absent before there is one). The avatar and the name both open the editing sheet.
- **Three stat tiles** overlap the band's bottom edge (-18dp), `surface` at `elevation1`, `radiusLg`: **racha** (days),
  **palabras** (words at Familiar or Dominada) and **llaves** (§9). Numbers are `title` with tabular figures; the label is
  `caption`. Each is derived from events and sessions like every stat (CLAUDE.md), and each is one accessibility element
  ("12 días de racha"). Pressing racha opens Estadísticas, llaves opens Llaves, palabras opens Palabras.
- **Sections of rows**, each a `surface` card (`radiusXl`, `elevation1`) under a `label` heading in `textMuted`. A row is at
  least `listRowMin` (56) tall: a 32dp tile with an icon in a category `tile` tone (`onTile` icon), the title in
  `bodyStrong`, an optional `caption` note, and on the right a switch, a `SegmentedControl`, a value or a chevron. Rows
  with a switch toggle on the whole row. The tile tones are decoration only and never carry meaning on their own.
  1. A card of one row: **Estadísticas**, with "Racha, aciertos y tus palabras" as its note (`/stats`). The note is fixed
     text: showing the accuracy here would read every answer ever given each time Perfil opens.
  2. **Estudio:** Meta diaria (the 10/20/30/50 `SegmentedControl` under the row's line), Recordatorio (the switch, with its
     permission, time and refused-permission states exactly as in Recordatorio diario below, expanding under the row),
     Juegos de escucha, Audio de palabras nuevas.
  3. **Apariencia y sonido:** Tema (Automático, Claro, Oscuro, under the row's line), Sonidos, Vibración.
  4. **Tu cuenta:** signed out, a `primarySoft` card (not a row) with "Guarda tu progreso", one line ("Entra con un código
     por correo y recupéralo en otro teléfono. Sin contraseñas.") and a `primary` "Entrar" button; signed in, one
     row with the address and a chevron. Both open Cuenta (§14 Cuenta), unchanged.
  5. **Más:** Nivel (`/level`, "Empezar por otro punto") and Créditos (`/credits`).
  A `SegmentedControl` sits under its row's title and note, full width, and not at the row's end as the sketch had it:
  "Automático, Claro, Oscuro" does not fit beside a title on a 360dp phone. A row's hairline is drawn above the row and
  the card clips the first, so a group can take rows from another component.
  The version number is a `caption` centered under the last card.
- **The editing sheet** opens over the screen like the language menu (§14): a `radiusXl` top-cornered sheet at `elevation2`
  on the `scrim`, "Tu avatar" in `title`, the avatar chosen at 96dp with its star ring, then the "Nombre"
  field (a `TextField`, up to 20 characters, with a counter under it, trimmed), then the choices: first the learner's own,
  "Tu inicial" (the automatic one, below) and "Foto", then the eight constellations in two rows of four, all 52dp
  avatars with the chosen one outlined by a 3dp `primary` ring; a `ghost` "Cambiar foto" when there is a photo; and last
  a `primary` "Guardar" button. The name sits above the grid so the preview and the field stay in view while the
  keyboard is up (seen in the simulator, 1 December 2026: with the grid first, the preview scrolled away). Choosing an
  avatar previews at once; nothing is saved until "Guardar" or the keyboard's done key, and closing the sheet drops the
  change. A name that is empty saves as nothing and the header shows "Tú".
- **Avatars (changed 1 December 2026, Lars's idea: the default is the learner's initial made of stars; sketch updated):**
  drawn in Skia (§12), a disc in one of the eight category `tile` tones with stars joined by lines in `onTile`; no art
  files, so they cost no download and pass contrast in both themes. There are two kinds:
  - **Tu inicial (the default, "automatic").** The first letter of the name drawn as a constellation: 5 to 9 stars on the
    strokes of the letter, joined by lines so the letter reads. Which letter: the first of the name; with no name, the
    first of the part of the signed-in address before the `@`; with neither, the neutral avatar (one large star with two
    small ones). Case and accents are ignored (Á is A); the Ñ is its own glyph, the N with a small arc of three stars above. A character
    with no glyph (a digit, an emoji, a letter of a script not drawn yet) is skipped and the next letter counts; a name
    with no letter to draw falls to the address, and none at all gives the neutral avatar. It follows the name: changing "Lars" to "Ana" changes L to A.
  - **The eight constellations,** 3 to 5 stars each, chosen by hand.
  - **Foto (built 2 December 2026).** The learner's own photo, cut to the avatar's disc. Until there is one, its tile shows an
    image icon on `surfaceSunken` and pressing it opens the phone's own picker (`expo-image-picker`, approved by Lars on
    2 December 2026; library only, no camera); once there is one, pressing the tile chooses it and "Cambiar foto" picks
    another. The system picker crops to a square; Skia then scales the choice to 256 by 256 pixels and encodes a JPEG
    (about 20 KB), which is all the app ever keeps or sends. The picker asks for no permission, and `app.json` blocks the
    camera and storage permissions the library's manifest would add. The photo stays on the phone while another avatar is
    chosen, so choosing "Foto" again needs no new pick; a photo avatar on a phone without the photo (before it
    downloads) shows the initial.
  - **Glyphs are data, not code.** One table keyed by letter holds each glyph's star positions and its tone, and the tone
    is fixed per glyph so a letter is always the same color. Today it has A to Z and Ñ (27 glyphs); a script is added by
    adding rows, never by branching on a language (CLAUDE.md, Languages). The table is drawn by us, so it has no license
    to record.
  - **What is stored** is `auto` (until the learner chooses), `photo` or a constellation key (`constellation-3`); the
    photo itself is the 256-pixel JPEG as base64 in `local_settings`, and never a letter or an address. A key no longer known falls back to `auto`. The address is read on the phone only to find the
    letter and goes nowhere new.
  - **Small sizes:** at 40dp and under (Inicio's button, 36dp) the lines stay but get thicker (6.5 of the 100-unit
    disc, against 2.4) and the stars a little smaller, so a letter reads as a letter. Seen in the simulator on 1 December
    2026: dropping the lines and enlarging the stars made the W an unreadable clump. Still to check on the A22 (§16).
  Avatars never mean anything: no level, no league, no reward.
- **Built (avatar, name, sheet and Home's button 1 December 2026; the rest of the screen 2 December 2026).** Both choices
  are on this phone only: syncing the key and the name to the account, and the privacy policy line that goes with it,
  come with that sync. The header band is a Skia gradient from `sky` to the violet of Home's horizon with a small star
  field, drawn in the dark palette in both themes with a light status bar; the three tiles overlap its lower edge by
  20dp and wrap to two rows at the largest font. Seen in the simulator in both themes; the A22 is still to check.
- **Where it shows:** Home's avatar button (§13) draws the chosen avatar at 36dp in place of the person icon, and Ligas
  and Comunidad will use the same one when they exist.
- **Storage and sync (built 2 December 2026):** the key and the name are choices of this phone (`local_settings`, like the
  others) and, while signed in, they are kept in the account's `profiles` row (one row per account, with the time the
  choice was made) so they come back on another phone. The later choice wins: a phone that never chose takes the
  account's, an account with none takes the phone's, and what is taken from the server keeps its time so it is not sent
  back. It runs with the other syncs and right after "Guardar". The photo travels with the profile: before the row on the way
  up (to the private `avatars` bucket, one object per account at `<account id>/avatar.jpg`, policies that let an account
  touch only that name) and before anything is saved on the way down, through a signed link of 60 seconds. Deleting the
  account removes the object first through the Storage API, since the account's own deletion cannot; if that fails the
  account is not deleted and pressing again retries without a new code. A name is personal data, so `legal/pages/privacy.html`
  says so (it replaces the line that said Lyra collects no name), the deletion page lists the profile, and the terms
  version moved to 2 December 2026. Nobody else sees a name or an avatar until Ligas or Comunidad exist, where the
  visibility is decided then. Erasing this phone after deleting the account also erases them.
- **States:** long names wrap to two lines then shrink; the stat tiles stack their label under the number at the largest
  font and the three tiles wrap to two rows if they must; while the stats load the tiles show `surfaceSunken` placeholders
  and everything else is usable; offline changes nothing (all of it is local). Screen readers read the header as one
  group ("Lars, aprendiendo inglés desde diciembre de 2026") with "Editar perfil" as its action.

**Credits:** a screen that lists every dataset and recording the app ships with its source, license and required
attribution, read from the same records as `content/LICENSES.md` (word lists, translations, Tatoeba authors when a CC BY
sentence is used, audio, icons, fonts, mascot).

**Built 26 November 2026,** ahead of settings: reached from a `ghost` "Créditos" button at the bottom of Home, which moves
into Ajustes (done, 26 November 2026). A `ScreenHeader` ("Créditos"), one line saying what the screen is, one card per installed
pack ("Palabras en inglés"; one entry per source in the pack's metadata: what it is, the attribution word for word, the
license, "Ver fuente" and "Ver licencia" in the in-app browser, and a share-alike line when the word list asks for it) and
a "La app" card (fonts and icons; the mascot joins when its art exists). Attributions are legal text and are not
translated. It works offline; only the links need a connection.

### Cuenta (built 25 November 2026, reached from Perfil)

Signing in is optional and never needed to study. It uses an emailed code, never a password. A `ScreenHeader`
("Cuenta") over one `surface` card whose content follows the state:

- **Signed out, address:** "Guardar mi progreso", one line saying a code is coming and there are no passwords, a
  `TextField` for the email, a `Checkbox` ("Tengo 13 años o más y acepto los Términos de uso y la Política de
  privacidad.", the age from `legal/legal.json`), the two `ghost` buttons "Términos de uso" and "Política de privacidad",
  and the one `primary` button "Enviar código". No code is asked for until the box is ticked, because asking already
  stores a new address on the server; tapping the button without it says why under the box. Everyone ticks it, returning
  learners too, since one code both creates an account and signs in. The links open in the phone's in-app browser. The
  acceptance is saved once the code works.
- **Signed out, code:** "Revisa tu correo" and where it was sent, a `CodeField` of 6 boxes (Supabase's Email OTP Length must be 6). The sixth digit sends the code at
  once; a code that is refused is cleared so the next can be typed straight away. "Entrar" stays as the `primary` button, and
  there are two `ghost` buttons: "Reenviar código" and "Usar otro correo".
  Supabase allows one code per address every 60 seconds, so the resend button stays enabled but reads "Reenviar código en N
  segundos" and does nothing until it reaches zero.
- **Signed in:** "Sesión iniciada", the address, a line saying the answers are saved to the account when there
  is a connection and come back when signing in on another phone (all in the background: it never blocks studying and
  waits while offline), "Cerrar sesión" as
  `secondary`, a note that signing out removes nothing studied on this phone (events and cards stay in SQLite), and
  the same two legal `ghost` buttons, and "Borrar cuenta" as a `ghost` button that opens the deletion flow below.
- **Errors, in words under the field:** not an address, a code with missing digits, wrong or expired code (asking for a new
  one), too many codes, no connection (the request got no answer), the server failing or being slow (it answered with an
  error), and anything else. A request in flight turns the button's label into "Enviando…" or "Comprobando…" and a
  second tap does nothing; what was typed is kept.
- **Unavailable:** if the app was built without its Supabase settings, one line says sign-in is not available. Study is
  unaffected.

An address Lyra has not seen creates the account with the same code. Learners signed in before the checkbox existed are
not asked (§16).

Once a code works, the first sync of that sign-in plays on its own night screen, "Trayendo tu progreso" (below), before
the card shows the signed-in state.

### Trayendo tu progreso (after signing in; decided with Lars, 9 December 2026; built, phone check pending)

**Why:** signing in after studying as a guest flipped the card to "Sesión iniciada" at once while the sync carried on
unseen; a couple of seconds later Home read everything again and its stars, streak and avatar changed in one jump
(Notion, "Loading account screen after sign-in"). This screen lets the learner see their progress arrive, and Home is
already up to date when they reach it.

**When:** only right after a code works, wherever the code was typed (Cuenta, the end of onboarding, the welcome's
sign-in), and only for that sign-in's first sync pass. Every later pass (coming back to the foreground, a session ending)
stays invisible, as now. Signing out and in again on the same phone shows it again.

- **No flash:** if the first pass ends within 400 ms the screen is never shown and the flow goes on as below. Once shown
  it stays at least 800 ms, so a fast pass still reads.
- **It never holds the learner** ("Studying never waits for it", `SyncRunner`): after 4 s a `ghost` button
  "Seguir mientras termina" appears (it fades in, nothing jumps), and leaving lets the pass finish in the background as
  any other. Android back does the same as that button.

**Layout:** a night screen (§2, `NightScreen`, dark palette whatever the theme, the still star field), with one column
centered on it: Lyra at 200dp (`MascotSlot`), a title, one line, the steps, and the button at the bottom over the safe
area. It fades in over the screen it opens on (§6, "In another's place") and closes back to it: Cuenta then shows
"Sesión iniciada", and the end of onboarding offers "Listo". With reduce motion both are the usual `durationFast` fade.
Each phase fades in over the one before (`durationBase`) as the title changes.

| State | Lyra | Title (draft) | Below it |
| --- | --- | --- | --- |
| Bringing | `listening` | "Trayendo tu progreso" | "Lyra va a buscar tus estrellas." and the three steps |
| Done | `happy` | "Todo en su sitio" | What came back, then the `primary` button "Seguir" |
| Stopped partway | `sleepy` | "Ahora no se pudo" | That the account is ready, what is on this phone is safe and the rest comes with the next sync, when there is a connection; "Seguir" |

- **The steps are the sync's own, never a made-up bar (principle 1):** "Respuestas" (terms and events), "Racha y partes"
  (placements, sessions, opened parts) and "Perfil". Each is waiting (an empty ring), running (a filled dot) or done (a
  check): shape as well as color (principle 3). Once the pass has moved past "Respuestas" it carries the count the server
  gave back ("412 respuestas"), when there is one. A step moves only when the pass reaches it. No percentage and no
  countdown. The steps are shown only while bringing.
- **Done says what came back, from the database after the pass:** the words learned and the streak, as Home shows them
  ("286 palabras, racha de 12 días."). When this phone studied as a guest, one more line says that what was learned here
  joins the account (it does: events are append-only and both sides are kept); the line is shown when the pass sent
  answers up. A new account with nothing on the server and nothing here skips the numbers: "Tu progreso se guardará en tu
  cuenta."
- **A pass that stopped partway is not an error dialog:** it is an expected state (§10: Lyra may appear), plainly worded
  with no joke (§8: account text). A pass that fails is shown at once, however quick. Nothing is lost and the next pass carries on.
- **Copy:** the strings above are drafts for the native-speaker review (§16). At most one exclamation mark; none is used.
- **Accessibility:** the title is the header; each step change is announced politely; "Seguir" and "Seguir mientras
  termina" are 48dp; the column scrolls at the largest font and with text 30% longer.
- **Built from:** the sync runner writes where its pass is (`src/features/sync/sync-progress.ts`); the screen reads it
  and takes the words and the streak from the same summary as Perfil. The screen opens from the one place a code is
  accepted (`AccountPanel`), so Cuenta and the end of onboarding both get it. No new dependency.

### Borrar cuenta (built 25 November 2026, from "Borrar cuenta" in Cuenta while signed in)

A screen that opens over Cuenta (`ScreenHeader` "Borrar mi cuenta"), on the plain background, not in a card, so the
choice chips line up with the gutter. Plain, serious copy (🔒 §8: no jokes in account and deletion text). Three steps:

1. **Choose:** one line saying the account and every answer saved on the server will be deleted and that it cannot be
   undone; "¿Y lo que estudiaste en este teléfono?" with two chips, *Conservarlo* (default) and *Borrarlo*, and a line
   under them for the selected one. Keeping leaves the phone a guest with its words and reviews as they are, ready to
   save into another account; erasing deletes this phone's answers and card progress (words, packs and the device id
   stay). `primary` "Enviar código" (a code to the signed-in address that can never create an account) and `ghost`
   "Cancelar".
2. **Code:** "Confirma con un código" and the 6-box `CodeField`. Unlike sign-in, the sixth digit does **not** send
   anything: deleting waits for the `danger` "Borrar cuenta" button ("Borrando…" while it runs). A code that is refused is
   cleared; errors reuse Cuenta's wording (wrong or expired code, no connection, server, too many codes).
3. **Done:** "Cuenta borrada", one line saying what happened to the server and to this phone, and `primary` "Listo".

Order of events: the code is checked, the server deletes the account (the server also insists on a code from the last
5 minutes), then this phone is cleaned in one transaction, then it signs out. If only the phone cleanup fails, the same
button finishes the phone without asking for another code. This step has no `primary`: the `danger` button is the
action, and "Cancelar" stays `ghost`.

### Misiones (decided by Lars, 29 November 2026; built; redesign decided 3 December 2026, built; phone checks pending)

Short goals that are all learning, so there is a reason to open the app beyond the streak. The data and the rules behind
it are in `docs/ARCHITECTURE.md` (Misiones). The first version rewards nothing but the quest itself: no gems, no prices,
no chests (§9's "no random rewards" holds here too). Mature tone (§8): no guilt, no ticking countdown, no "you missed it".

The first build was a flat list of identical cards. The redesign (approved by Lars on 3 December 2026 from a mockup)
gives the screen Lyra at the top, a quest of the day that stands out, motion, and achievements as medals.

**The screen** (the Misiones tab, a day screen, not a night one), top to bottom, `space.s7` between blocks:

- `ScreenHeader` "Misiones".
- **Lyra's card** (below).
- **Hoy:** a section header with "Nuevas mañana" (`caption`) at its end, and the three daily quests, **hardest first**:
  the quest of the day, then the medium one, then the easy one. The order never changes when one is completed.
- **Esta semana:** the same header with "Nuevas el lunes", and the two weekly quests.
- **Logros:** a section header with the **"Ver todos"** button, the `caption` "Los que tienes más cerca" and three medals.

No timer anywhere. The screen pads its bottom for the floating bar (§13). States: loading as other tabs load; if the data
cannot be read, one line saying so (studying is not affected); offline it works fully, since everything is on the phone.
Quest cards and medals are not tappable; "Ver todos" is the screen's only control.

**Lyra's card.** A card on the night `sky` (`radiusXl`, a few still stars), also in light mode: the `MascotSlot` at 96dp,
her head only (`avatar`, as on Home; Lars, 9 December 2026), beside one line in `bodyStrong` `starlight`, and under the line three short
pills, one per quest of today, gold (`star`) for each one completed, with "1 de 3 hoy" in `caption`, also `starlight`.

The line says how today stands, and only that: it names no quest and quotes no number, never mocks, never sounds sad and
never hurries (§10). The first state that applies, from the top:

| State | Today's quests | For example |
| --- | --- | --- |
| All done | three completed | "Las tres de hoy, hechas. Mañana te espero con otras tres." |
| One left | two completed | "Solo queda una." |
| Under way | any progress | "Buen ritmo. Vamos a por las siguientes." |
| Not started | no progress | "Tres misiones para hoy. ¿Empezamos?" |

Each state has at least three lines. The local date picks one, so it holds all day and changes from day to day. When all
three are done, a still gold glow sits behind the slot.

**The quest of the day** is the hard one: a 2dp `star` border, `space.s5` padding, a pill "Misión del día · Difícil"
(`hintSoft`, `starText`, a small star), its icon on a 52dp `primarySoft` tile, its title in `title`, and a 12dp bar with
"2 / 5". The border and the words set it apart, not color alone.

**The other quest cards** are as in the first build: the metric's icon, the title, the progress bar and "9 / 15" in
tabular numbers. The two daily ones also say "Media" or "Fácil" (`caption`, `textMuted`) at the end of the title's row.

**A completed quest**, on any card: a 28dp gold round seal with a check takes the icon's place (the quest of the day
keeps its tile and wears the seal on it), the bar is full in gold (`ProgressBar` gains a `star` tone) and "Cumplida" in
`starText` replaces the numbers.

**Logros on Misiones:** the three unearned achievements closest to done (the highest share of their target; ties in the
catalog's order), side by side. With fewer than three left, the latest earned fill the row after them, and the `caption`
goes once none is left. **"Ver todos"** is a pill button (`primarySoft` fill, `primaryText`, at least 48dp tall) with
those two words and no count.

**A medal** is a card with a 64dp disc (72dp in the showcase), the achievement's title and one line:

- **Not yet:** a ring in `primary` as far as the progress has come, over `border`; the metric's icon in `textDisabled` on
  `surfaceSunken`; the line is "87 / 100".
- **Earned:** a gold disc with the icon in dark ink; the line is the date ("2 dic") in `starText`.

**All achievements** (`/achievements`, a stack screen over the tabs, header "Logros" with back): a night-sky card with a
gold trophy medal, "2 de 9 conseguidos" and a gold bar; then **Conseguidos**, newest first, and **Por conseguir** with
the `caption` "Los más cercanos primero", each a grid of three medals across. A section with nothing in it is left out.
It lists the whole catalog, none hidden.

**Motion** (all on the UI thread, none ambient, no sound or haptic: the results already celebrated):

- **Entrance:** the first time the tab is shown after the app starts, Lyra's card and then each block below it rise 12dp
  and fade in, 60 ms apart (`durationBase`, `easeEnter`). Not on later visits: a swipe shows the tab while it moves, and
  content already seen must not vanish to arrive again. The showcase does the same with its medals each time it opens.
- **Bars** fill from what the learner last saw to where they are now (`springSettle`), starting when the tab is the one
  shown. A quest never seen starts empty. If what was seen is more than what there is now, the bar is simply shown.
  Numbers show their final value at once.
- **The seal:** a quest completed since the last visit gets its seal with `springPop` and one gold ring that spreads and
  fades, once, after its bar has filled.
- **Lyra reacts:** the first visit that finds all three daily quests done, her star pops (`springPop`) as the glow fades
  in.
- **Reduce motion:** everything is shown in its final state with a 160 ms fade (§6).

What was last seen is kept on the phone only (`docs/ARCHITECTURE.md`, Misiones).

**On the session results (since 2 December 2026):** what a session completed has its own screen, the missions screen (§14,
Session results). **Contrarreloj's results** keep the pills described here: a quest a run completed is one pill, "Misión
cumplida: Acierta 15 palabras", or "2 misiones cumplidas" when there are more; an achievement pops like the streak's
milestone, and never two milestones at once.

**Accessibility and text:** a card reads as one sentence ("Acierta 15 palabras, 9 de 15", "…, cumplida"), and the quest
of the day starts with "Misión del día, difícil". Lyra's card reads as its line and then "1 de 3 hoy"; a medal reads
"100 palabras aprendidas, 87 de 100" or "…, conseguido el 2 dic". Progress never rests on a bar, a ring or a color alone
(numbers, dates and the check carry it). Titles wrap freely at large font scales: the tier label drops under the title,
"Ver todos" and the day's renewal under their headings, and the medals become one per row, disc beside text. Titles and
Lyra's lines are checked with long text and in every interface language.

**Later, with rewards** (Lars's idea, 30 November 2026; not built): when completed quests have rewards to claim, the
Misiones tab shows how many are waiting (1, 2, 3) as a count at the top right of its icon. It waits for rewards to be
designed, since the first version has nothing to claim; its look, what claiming is and what a screen reader hears are
decided then.

**Icons** are ones the app already draws (the flame for streaks and days, the state stars, the key, the trophy), in
`primary`. **Open, to decide:** whether the Misiones tab shows a dot after a completion, whether Home shows today's
quests (the Inicio redesign, §16), and the copy (native-speaker review before the closed test, like all copy).

### Later (designed here before they are built)

Gems, the Store, Leagues and Community each get their section in this file before their phase starts (quests without
gems are above). Rules already fixed for them:

- 🔒 Gems and powerups never change answers, ratings or which words are due. A hint powerup is recorded as a hint.
- 🔒 League XP multipliers are capped (at most ×2, once a day), count only accurate answers, and are applied on the server.
- 🔒 No purchase prompt, store link or gem offer during a session or on its feedback.
- 🔒 Offline study is never behind a paywall.
- Community has no free-text chat until a moderation plan is designed and approved.
- Contrarreloj (above) is the base of the competitive modes (league points, gems, friendly matches where the best score
  wins, bosses; Lars, 29 November 2026). 🔒 Any score other people see is computed on the server from the run's synced
  events, never sent by the app, and Contrarreloj answers never schedule a word, whatever they earn.

## 15. Accessibility (🔒)

- Touch targets at least 48dp.
- Text follows the system font size; layouts are checked at the largest setting.
- TalkBack reads every screen in a sensible order; icon-only controls have labels; game tiles announce their state
  ("chaqueta, correcta").
- Feedback never relies on color alone (§1, §7).
- Reduce motion is respected (§6).
- Every game can be played without audio, except games whose whole point is listening, which say so and can be skipped in
  settings.

## 16. Open in this file

- Redesign of December 2026 ("night scenes"; decided with Lars, 11 December 2026): the target look of every tab, the
  login and the welcome screen is specified in `design/REDESIGN-2026-12.md`, which wins over this file where they
  differ until each step is built and this file is updated. Nothing in it is built yet.
- Perfil avatars (§14 Profile): check on the A22 that the letter constellations read at 36dp on Home; approve the 27 glyphs
  (A to Z and Ñ, drawn 1 December 2026 in `src/features/profile/letter-glyphs.ts`).
- Language menu (§14): whether Misiones (quests and achievements) follow the chosen language or the learner.
- Contrarreloj (§14): tune the Recarga values and the 800 ms wrong-answer pause on the A22; check that the correct sound
  at one answer a second is not tiring (if it is, a quieter variant for this mode); check that the card on Inicio stands
  apart without competing with Aprender, in dark and in light mode.
- The state thresholds (7 and 60 days) were set with the scheduler's measured numbers in phase 5; revisit them with real
  learner data.
- Tab labels and all copy get a native-speaker review before the closed test.
- Tab labels at the largest system font size (§13 The bar): five labels in a 360dp pill do not fit at a font scale of 2.
  Options: let only the tab labels follow the system font up to a cap (as answer tiles already may, §3), or show the
  label of the active tab only from a large font scale on. Decide on the phone with the bar built.
- Profile, to design before it is built (asked by Lars, 29 November 2026; today Perfil is three buttons, §14): a profile
  picture, a nickname and the rest of what makes a profile the learner's own. Decide what a guest has, what syncs, and,
  before anyone else can see a name or picture, how it is moderated. A new stored field updates the privacy policy.
- Inicio redesign before 1.0.0 (Lars, 29 November 2026): with the bar in place, Home loses its buttons; the redesign
  decides what fills it and whether the sky moves to Palabras (§13). Palabras as a path (§14 Learn, 8 December 2026) has only a night band with the progress there.
  **Aprender card** (§14 Home, decided 30 November 2026): measure the pulse with the constellation, and the swipe between
  tabs (§13), on the A22 in a release-like build before they ship.
  **Swipe between tabs** (§13, decided 30 November 2026): kept as long as tab screens have no sideways gesture of their
  own; if one is ever needed, weigh it against the swipe then. Check on the A22 that the screen a swipe brings in, which loads once chosen, does not
  flash.
  **Home's horizon** (§2; built 30 November 2026): check on the A22 both gradients for banding (the dark one is the
  likeliest), the lit card against each, the light mode status bar change while scrolling, the largest font, and the calm
  and out cards.
- Night screens (§2): measure the star field and the constellation together on the A22 in a release-like build; if they
  hold, consider letting a quarter of the field twinkle (it would then be the screen's ambient animation, sharing the
  pulse's clock and watchdog). Check the night-to-paper transition in light mode on the phone.
- Misiones redesign (§14, decided 3 December 2026): once built, check on the A22 the entrance and the bars while swiping
  into the tab (60 fps in a release-like build), three medals across at 360dp with long titles, and the largest font.
  Lyra's lines need the same copy review as all copy.
- Mascot art (Lars, brief in §10): not needed for 1.0.0; the placeholder ships until it is ready.
- App icon (§5): check it on the A22 launcher, themed icons included, in an installed build.
- Native splash (§14, Start-up): check it in a release build on the A22 (size of the star, the status bar over it, the
  change to the first screen). `eas.json`'s `preview` profile builds that APK (arm64 only).
- Duotone icon set: made later. Until then, the few icons the components need (check, close, speaker) are simple paths
  drawn for Lyra in `src/ui/icon.tsx` (`assets/icons/LICENSE.md`).
- Asking a signed-in learner to accept: those signed in before the checkbox, and everyone when the terms change. Needed
  before the server requires an acceptance to upload answers (`docs/ARCHITECTURE.md`, Terms acceptance).
