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
6. **Dark only** (Lars, 13 December 2026): no theme setting, and the app does not follow the phone's. A part that is paper
   (the welcome, a quest card) asks for the light palette itself. Where this document still says how something looks in
   light mode, that applies only to such a part.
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
(§14) and a group's word list (§9; the full-screen sky of a part went on 15 December 2026) (and Constelación, until the language sky was taken out on 2 December 2026; Home until 30 November 2026, when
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

### The horizon gradient

Inicio's night horizon (30 November 2026) went with the old Home screen on 12 December 2026; the five tabs are night
screens now (`design/REDESIGN-2026-12.md`). The `horizon` stops stay as the night of Perfil's header (§14 Profile).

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
optical-size cut (`BricolageGrotesque-Bold.ttf`), Figtree the static Regular, SemiBold and Bold files. 🔒 Only these four font files ship, plus Nunito Bold for the pixel-art Inicio, the pixel-art game
screens and the pixel-art Perfil (§14; decided by Lars, 13 December 2026; `assets/fonts/Nunito-Bold.ttf`), and Jersey 10 for
the titles and big buttons of the onboarding (§14; Lars's pack, 19 December 2026). Another family or weight is a change to this file.

### Scale

Sizes are sp and scale with the system font size (🔒 never `allowFontScaling={false}`).

| Token | Family / weight | Size / line height | Use |
| --- | --- | --- | --- |
| `giantNumber` | Bricolage 700 | 128 / 140 | The gain on the session summary (§14), follows the system font up to 1.2× |
| `heroNumber` | Bricolage 700 | 40 / 44 | A large count, tabular figures (unused since the old Home screen went) |
| `wordHero` | Bricolage 700 | 48 / 54 | The word being studied on a game card |
| `display` | Bricolage 700 | 34 / 40 | Results headline, onboarding titles, big stats |
| `title` | Bricolage 700 | 24 / 30 | Screen titles, pack names |
| `heading` | Figtree 700 | 20 / 26 | Section headings, card titles |
| `body` | Figtree 400 | 16 / 24 | Body text, example sentences |
| `bodyStrong` | Figtree 600 | 16 / 24 | Answer tiles, emphasized body |
| `label` | Figtree 600 | 14 / 20 | Buttons, chips |
| `caption` | Figtree 400 | 12 / 16 | Metadata. 12sp is the smallest text in the app |
| `tabLabel` | Figtree 600 | 12 / 16 | Tab bar labels only (§13) |
| `speech` | Nunito 700 | 14 / 18 | Lyra's bubble and the course panel's small lines on Inicio (§14) |
| `panelTitle` | Nunito 700 | 16 / 22 | The zone's name on the course panel (§14) |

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
pressed, an element drops one level and scales to 0.96, a card or row to 0.985 (the press-down).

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
| `durationInstant` | 80 ms | Press feedback, toggles |
| `durationFast` | 120 ms | Small fades, exits |
| `durationBase` | 240 ms | Screen and sheet entry, most transitions |
| `durationSlow` | 360 ms | Large movement |
| `durationScreen` | 280 ms | A screen arriving (Screens, below) |
| `durationActivity` | 320 ms | An activity arriving (Screens, below) |
| `durationExercise` | 220 ms | An exercise arriving in a session; the one answered leaves in 70% of it |
| `durationScreenBlocks` | 200 ms | How long an arriving screen's blocks wait for it |
| `durationArriveStep` | 60 ms | Gap between blocks arriving on a screen (Entrances, below) |
| `durationCelebrate` | 600–1200 ms | Results and milestone sequences (whole sequence ≤ 2.5 s, skippable by tap) |
| `easeStandard` | cubic-bezier(0.2, 0, 0, 1) | Things that move on screen |
| `easeEnter` | cubic-bezier(0.16, 1, 0.3, 1) | Arriving |
| `easeExit` | cubic-bezier(0.4, 0, 1, 1) | Leaving (about 70% of the matching enter duration) |
| `easeGrow` | cubic-bezier(0.4, 0, 0.2, 1) | Growing out of something small: starts gently, so its origin is seen |
| `easeRelease` | cubic-bezier(0.34, 1.3, 0.64, 1) | Letting go of something pressed: past its size and back |
| `springPop` | dampingRatio 0.65, duration 350 ms | Correct match pop, badges appearing, stars brightening |
| `springSettle` | dampingRatio 0.8, duration 400 ms | Tiles sliding into place, drag release |
| `springSoft` | dampingRatio 1.0, duration 300 ms | Sheets, cards, anything that must not wobble |

Spring values are written as Reanimated 4 `withSpring` duration/dampingRatio configs; check the installed Reanimated docs
when implementing.

- 🔒 **Nothing pops in or out in one frame.** Everything that appears or leaves animates (at least a 100 ms fade).
- Leaving is quicker than arriving.
- 🔒 **Animations run on the UI thread** with Reanimated shared values and worklets, or inside Skia. Never React state per
  frame.

**Speed:** Lars found the first tuning too quick to enjoy, so everything that moves (`base`, `slow`, `screen`, `screenBlocks`, `activity`, `exercise`) takes 1 / `motionSpeed` as long, 0.75 for now; press feedback, `fast` and the stagger step keep their times. **Nothing slides up from the bottom:** sheets and the FeedbackSheet settle in place (`settleIn`, `src/ui/sheet-motion.ts`).

Retuned on 15 December 2026 (Lars): durations, the enter and exit curves, the pop and the press-down follow a motion
brief Lars chose; the architecture and the tab swipe stay. The **Laboratorio de movimiento** (`src/features/motion-lab`,
from Perfil in development builds only) plays each preset from these tokens, with controls for duration, curve, damping,
distance, scale and speed; what is tuned there is copied into `src/ui/theme/motion.ts` by hand.

**Exercises** hand over in `durationExercise`: the one answered leaves `space.s6` to the left on `easeExit`, the next
arrives from `space.s6` to the right on `easeEnter`, overlapping. **Pressing** scales a control to 0.96 and a card or
full-width row to 0.985 (`PressDown`'s `large`).

### Screens (decided with Lars, 8 December 2026; sketch "Transiciones de Lyra"; built, phone check pending)

**The movement says where you went.** A screen leaves the way it came (`easeStandard` both ways;
an activity leaves on `easeExit`), in less time than it took to arrive. Where a screen fades as it moves, it is solid by halfway, so two screens are not read through each other.
Built in `src/features/navigation/screen-motion.tsx` with Reanimated, because the navigator's own
animations do not take our curves or durations. Each route file wraps its screen (`movingScreen`): the router only holds a
screen for its way out when asked from inside it (a navigator's `screenLayout` is outside, and closing was a cut).

| Kind | Screens | Arrives |
| --- | --- | --- |
| A step further in | Everything not below: Estadísticas, a group, a word, Cuenta, Créditos | From a quarter of the width to the right, fading in, `durationScreen` |
| Starting an activity | Session, Repaso, a Contrarreloj run, onboarding, Perfil (Lars, 15 December 2026: Perfil no longer grows out of the avatar) | Settles from 102.5% of its size, fading in, `durationActivity` on `easeEnter`: a touch larger than the screen, so no edge shows |
| In another's place | Recuperando tu progreso (§14) | Only fades in, over the screen it replaces. Nothing slides |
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
  settled in under 0.8 s, plus the wait for a slide, and nothing waits on blocks below the fold.
- **A tab plays it once per run of the app** (Lars): tabs stay mounted, so coming back to one shows it as it was. A screen
  that opens over another plays it each time it opens.
- Screens that are plain lists of settings (Ajustes, Cuenta, Créditos) have no stagger: their slide is enough (Lars).
- **Inicio has none:** on a cold start it is built behind the splash, which is its entrance, and an entrance played there
  would be over before the splash lifts. Lyra has her own life.
- The sky of a header (Perfil) stays still: it is the screen's own edge, and a block that rises would show the page
  behind it. What is under it arrives.
- A virtualized list staggers only the rows of its first screenful; rows mounted later by scrolling appear without it.
- With reduce motion: one `durationFast` fade, with no rise and no stagger.

### Background scenes (asked by Lars, 13 December 2026)

Inicio, Palabras, Misiones and the games have a silent looping video behind them (`assets/video`, played by
`AmbientVideo`). It pauses when its screen is not in view or frames drop under the budget below, and reduce motion shows
a still. **In the games it keeps moving while an answer is being given**, an exception to the pause rule below, to be
confirmed by Lars on the A22.
When a session intro or a screen fades away, its video gives way to the still (`Leaving`): in the release build Android
paints a video's box black as its layer fades.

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
| Springs and slides | `durationFast` opacity fade |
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
  chapter are neighbours in the sky. The card is 4:3.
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

### Groups and the path (groups decided by Lars, 27 November 2026; the path replaced keys, 10 December 2026; the Camino and the group screen built)

This replaces chapters cut into numbered levels, and then the keys that opened the parts. The rules and the data are in
`docs/ARCHITECTURE.md` ("Word groups and the path"); the reasoning is in `docs/path-without-keys.md`. The word "key"
(`llave`) no longer means anything in Lyra: nothing is earned, spent or held to open content, and the word "star" means a
word's state or a part's medal (below), never a currency.

**Rules the learner sees**

- A group is every word of one topic. It is cut into **parts** of about 25%, easiest words first.
- The path is one road for everyone: **finish a step and the next one opens; know a part well and it earns stars.** A step
  teaches up to 6 new words, each asked in three rounds (§14, Session).
- Every part has 1 to 4 steps. A review node sits after every second part: the road stops there until the learner has done a review session. The road runs through three **zones** of rising
  difficulty; the next zone opens when the current one is done.
- A part has **0 to 3 stars**, a medal that blocks nothing: 1 when most of its words are learned (right on two different
  days), 2 when most are Familiar, 3 when most are Dominada. Stars follow the words and can drop when words are forgotten.
- A learner placed by the test sees the parts before their start as "Ya lo sabías"; they earn nothing and can be scrolled
  back to.
- 🔒 Nothing is bought, and there is no currency of any kind that opens content. No chests, random rewards or prices.
- Ajustes "Nivel" only offers repeating the test.

**The Camino** is Inicio (§14): a flat winding line of round nodes drawn in Skia, one canvas per part, virtualized. One
node per step with the group's icon (a clock for a review node): a check badge when done, a padlock ahead, a ring with a
halo on the next one (still with reduce motion). The path carries no text (Lars, 13 December 2026): names are heard by a screen reader and shown when the session starts.
Tapping the current node opens on the **session intro** for 2.5 s (a tap skips it), then the session, which loads behind it
(held: nothing is asked, played or timed until the intro has gone; Lars, 15 December 2026). A group with a scene
(`assets/session-intro/`, named by the pack's group id; made by Lars with ChatGPT) shows its silent background loop, standing
on the screen's bottom edge as wide as the screen with `sessionSky` above it, its icon playing once (2 s at 24 fps, then
holding its last frame) centred at 39% of the scene, and the name and part in Nunito under it at 53%. Reduce motion shows
the scene's still and the icon's last frame. A Contrarreloj run opens the same way (Lars, 15 December 2026) on the stopwatch over the racetrack (3 s, held 3.3 s): the
title is "Contrarreloj" and the line under it names the mode, the format and the clock ("Une las parejas · Recarga"). The run
loads behind it and its start count begins when the scene leaves. The Repaso button of Inicio and a group's practice open on the same scene, and the intro gives way to the session in a
`slow` opacity fade while the first exercise arrives under it. A review node has its own scene (Lars, 15 December 2026): the floating islands with the red book, which opens and closes once
(3 s; the intro holds 3.3 s) and is two thirds of the screen's width. A group with no scene keeps the night sky with the icon below.
Each group's icon on the path is Lars's pixel art (`assets/home/topics/`, named by the pack's icon key;
made by Lars with ChatGPT, 13 December 2026). Palabras and the group screen show the same art (faded for a group not started). A review node keeps the drawn clock.
A part has no node of its own (the stars node was removed, Lars, 13 December 2026). Past the last open zone only a foggy band
with a lock shows, with no nodes and no names, so the learner never sees the whole road. The lock means "not reached yet",
never a part a currency opens. **Not verified on the A22:** a long scroll, the change of zone, swiping between tabs.

**The gift of a part** is a `BottomSheet` over Inicio: "¡Parte completada!", the part's name and stars, then, at a
crossroads, one primary "Seguir: …" and up to two secondary "Cambiar a …", then the part's words with their translations.
Lyra rests over the title (`2-resting`, 200dp; 13 December 2026). The buttons come before the words so they are never below a long list. It opens by itself, only at a crossroads.

**Inside a group** (redone from Lars's video "Lyra-Palabras", 15 December 2026; PR 1 built the sky, PR 2 builds the screen,
phone check pending): the group's screen, reached from Palabras (§14, Learn). **A night screen whatever the theme**, with a
plum sky of its own (`PalabrasSky`, `src/ui/palabras-sky.tsx`; `palabrasSky` in the theme) and Nunito. It shows where each
part stands on the path and has no button to open anything.

- **Top to bottom:** a back button "‹ Palabras"; the group's pixel icon (Lars's, `assets/home/topics/`, 40dp) on a pixel panel
  beside the group's name in two lines and, when the part in view is finished (the path's steps of the part all done, not
  its words' states), a green check and "Parte terminada" under it; the **part tabs**; the part's words; the pinned button.
- **Part tabs:** one panel with a tab per part, equal widths, "Parte 1" … "Parte 4"; the one in view is filled lilac with plum
  text, the others have a thin lilac divider between them. A group with one part has no tabs. A part the path has not
  reached carries a small padlock in its tab. Tabs are the only way to change part (no swiping). A screen reader hears
  them as tabs, one selected. The finished check settles with a small spring when the screen opens and when a finished
  part is chosen (still with reduce motion).
- **Word cards:** one panel per word, in teaching order: the term (bold) over its translation (muted) on the left, its state
  on the right with the "Para repasar" line under it when it is due. The panel's right end takes the state's tone over a
  gradient (Familiar teal, Aprendiendo amber; Dominada gold, Por comprobar pink; Nueva none, plain panel). Each state has its
  small pixel icon beside its name. A card is pressable and opens the word's detail. The list scrolls.
- **A part the path has not reached** names no word: a pixel panel with a padlock and "Las palabras aparecen al abrir la
  parte." takes the list's place, and the pinned button is "Ver el camino" (only if the path reaches this part next, else
  the line "Cerrada. Llegarás a ella por el camino." alone).
- **Repasar este grupo** (decided by Lars, 28 November 2026; Repaso in §14): the screen's lilac button, **pinned at the
  bottom** above the valley, shown once any word of the group has been taught or checked; before that it is left out. Its
  arrows turn half a turn when pressed. It opens `/repaso?group=<id>` and practises the group's taught words of every part.
- **The sky:** the screen's whole background. 11 stars (one big, ten dots) swell in turn over a 12 s lap, rest at 65% / 48%;
  two cloud banks cross, melting into the sky at their left edge; a valley stands at the foot. It runs on the UI thread, is
  still with reduce motion and stops itself if frames are slow (§6 budget, `useLoop`).
- **Entering:** the usual screen slide, then the blocks arrive with `Arrive`. No silhouette of the group is shown first.
- **To check on the A22:** the sky's frame rate behind a scrolling list in a release build, the valley under the button on a
  short screen, the tabs of a 4-part group at 360dp, long names and large system fonts.

**What the results show** (built 28 November 2026, redrawn 2 December 2026): the preview of the part being studied, the one
holding the word most recently taught, with a chip naming the group and the part. See §14, Session results.

**What was decided and is gone** (kept here so nobody rebuilds it by mistake): the key chip, the key notice, the keys screen
(`/keys`), the spend-a-key list and the "the key turns" screen, the three free picks and the chooser of starting groups in
onboarding, "Abrir parte N · 1 llave" on the group screen, and the language sky (`/sky`, taken out on 2 December 2026;
Palabras is the map of the groups).
Gone with the group screen of 15 December 2026: the constellation preview on top of the group, the "Ver la constelación en
grande" screen (`/group-sky`), the small constellations of a part, swiping the header between parts, and the chips of
parts. A part's stars on the Camino and the session results keep their own previews.

## 10. The mascot: Lyra

Lyra is Lars's dog, drawn with a starry pattern in her coat. Art by Lars; Lars owns it, and the license and ownership note
live in `assets/mascot/LICENSE.md` like any other content. **Not needed for 1.0.0:** the placeholder ships until the art
is ready, and nothing waits on it.

- **Where she appears:** onboarding, Misiones (§14), empty states, session results,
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
  same frames in both. Lars re-exported them on 6 December 2026 with smoother motion: 285 KB each, over the 100 KB of the brief, with the same 35 shapes (so the same drawing cost) and five times the keyframes; the test now allows 350 KB, and the A22 decides whether that is fine. `MascotSlot` takes a `pose`, loops that segment through Skottie (a change of pose is a cut, see Pixel art below), holds its middle frame with
  reduce motion and stops at 45 fps (§6). `sad` exists in the art but no screen uses it (she is never sad at the learner). Skottie cuts off whatever leaves the
  512×512 composition, so nothing a pose draws may cross its edge: in `curious` her tilting head swings the question mark
  about 19 units past the left edge, so `Lyra_Avatar.json` has its `Camera_Bust` moved 34 units right (6 December 2026) and
  `MascotSlot` pulls it back. Lars should make the same change in his source file, or the next export loses it.
- **Pixel art (13 December 2026):** `Lyra.json` and `Lyra_Avatar.json` are now pixel-art versions
  generated with ChatGPT, at 24 fps. This replaces the smooth-motion rules above where they differ: there are no `:in` and
  `:out` segments, so a change of pose is a cut (`tooling/mascot/` built the older art and would overwrite this one); `sad` is stood in for by `idle` and `surprised` by `celebrating` until
  drawn; her head has no neck fade or camera shift; each file may be up to 1.3 MB. The splash ends with her lying down,
  head up, not on the app icon. Lars tried it on the A22 and it was fine (13 December 2026). The same day the blue-grey `Ground shadow` layers of the first poses (idle to sleepy) were taken out of
  `Lyra.json`, as was the shadow of the pack's `1-celebrating` (asked by Lars); a new export brings them back.

## 11. Components

Each lives in `src/ui` and takes only tokens. Every component has light, dark, pressed, disabled (where it applies),
largest-font and long-text states.

- **ThemedText:** every piece of text, in one type-scale style and one palette color. Nothing sets `fontFamily` or a size
  by hand.
- **Press-down (shared by everything tappable):** the surface scales to 0.96 (a card or full-width row to 0.985) and drops one elevation level while pressed.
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
  pressed (drop + 0.96), selected (`primarySoft` + 2dp `primary` border), correct (`correctSoft` + `correct` border + check
  icon), wrong (`wrongSoft` + `wrong` border + X icon), disabled-after-answer (50% opacity of content, not of the tile).
  🔒 A tile never changes size with its state: the icon has a reserved `iconSm` slot on each side in every state, so a
  check or X appearing never re-wraps the text (found on the A22, 24 November 2026). A tile fills the height its parent
  gives it, so tiles side by side are always the same height.
- **GameCard:** the word being studied: the word with its audio, translations, hint and example panel, in the pixel look
  (§14, Palabra nueva and Word page).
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
- **FeedbackSheet:** settles in at the bottom after each answer (fades in from a little smaller and lower, `durationBase` on `easeEnter`; a `durationFast` fade with reduce motion; leaves
  with `easeExit` in 70% of `durationBase`). Background `correctSoft` / `wrongSoft`, so the headline can be set in
  `correct` / `wrong` at 4.5:1. Correct: check icon, "Correcto", "**jacket**: chaqueta", audio button, "Seguir". Wrong: X
  icon, "Incorrecto", "Respuesta correcta: **jacket** (chaqueta)", audio, "Seguir". Never covers the answer the learner gave.
- **AudioButton:** an IconButton with the speaker icon and the label "Escuchar"; plays word or example audio; the on
  state shows while it plays.
  **Slow sentence (Lars, 29 November 2026, from a tester):** where the example sentence can be played (the GameCard: new
  word and word page), "Lento" with a **turtle** icon sits beside "Escuchar" under the sentence, hinted as "Escuchar la
  frase despacio"; the two wrap when their labels no longer fit. The word itself has no slow button. The turtle is drawn
  for Lyra like the other icons.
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
  it is never written by hand). The streak screen has its own `WeekPanel` with pixel-art flames (§14). A counted day is the lit flame; a past day not counted is a small `textMuted` dot (not a cross, never red);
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
- **Sheet and Dialog:** sheets at the bottom with `radiusXl` top corners, settling in like the FeedbackSheet (no sliding), `scrim` behind; dialogs only for
  destructive confirmations.
- **EmptyState:** mascot pose, one line of copy (humor allowed), one action.
- **Toast:** short confirmations at the bottom above the tab bar, 3 s, never for errors that need an action.
- **Constellation:** removed on 15 December 2026 with the last screen that drew one (the group screen); the star marks and the
  scattered night sky (`StarMark`, `StarField`) remain.
- **MascotSlot:** fixed-size frame (48, 96 or 200dp, and 150dp for Home) that shows a mascot pose or the placeholder, a Dominada
  word's star (§10). Decoration: screen readers skip it. It takes a pose once there is art to choose from.

## 12. Libraries this design needs

- `expo-font` (installed): Bricolage Grotesque and Figtree.
- `@shopify/react-native-skia` (installed, approved by Lars on 24 November 2026; in Expo Go): the one drawing engine for
  the constellation, glows, particles, duotone SVG icons (`ImageSVG`) and mascot animations (Skottie plays Lottie files).
  🔒 It replaces react-native-svg and lottie-react-native, which are not added.
- Pixel art (decided by Lars, 13 December 2026): raster PNGs at 1×, 2× and 3× in `assets/home/`, `assets/words/` and `assets/games/`, drawn with React
  Native's `Image`, are allowed for the night scenes of the redesign (scenery, props, node frames, the pixel meter and its
  halos). Lines drawn from data (the path), topic icons and anything that takes theme colors are still Skia.
- `expo-haptics` (installed, approved by Lars on 24 November 2026; in Expo Go): haptics.

## 13. Navigation

Five destinations, all in the tab bar from the start. A tab whose feature is not built yet is a **"Pronto" tab** until
it is (decided by Lars, 29 November 2026; this replaces the earlier rule of no tab bar under three destinations and no
"coming soon" tabs, because Lars wants to see the whole app together now):

| Tab | Route | Holds | Ships |
| --- | --- | --- | --- |
| **Palabras** (Learn) | `/words` | Word list with search, word detail | Built |
| **Misiones** (Quests) | `/quests` | Daily and weekly quests and achievements (§14 Misiones); gems, themes and powerups later | Built (before the closed test, Lars, 29 November 2026) |
| **Inicio** (Home) | `/` | The Camino, Repaso, Contrarreloj, daily goal (§14). Header: profile (avatar), target language, streak | Built |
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

- **Floating pixel bar** (13 December 2026, replaces the violet pill and the raised middle circle): the pack's 414×68 frame
  scaled like Inicio's grid, 12dp (`s3`) above the system navigation inset, the same on every tab. Art in
  `assets/home/navigation/`.
- **Content scrolls under it.** Every tab screen pads its scrolling content at the bottom by the bar's height, its gap and
  the inset, plus `s3`, so the last row can always scroll clear of it. Toasts sit above the bar.
- **The page fades out behind the bar** (3 December 2026): from `s7` above the bar down, a gradient goes from
  clear to the screen's `background`, solid from a quarter of the way down the bar to the bottom of the screen, so what
  scrolls under the bar never competes with it or shows below it. It takes no touches, comes and goes with the bar, and
  is a static style (no blur, no canvas).
- **Each tab:** a 32×32 pixel icon (on the grid) over its label, all five alike, Inicio still in the middle. The one in
  view has the violet pixel mark behind it and its label in cream; the others' labels are lilac. A screen reader hears
  "Palabras, pestaña 1 de 5".
- **"Pronto" tabs in the bar:** icon at half opacity and label in `textDisabled` until the one in view, with a 12dp lock
  badge on the icon. They can be pressed like any tab. A screen reader hears "Ligas, pronto, pestaña 4 de 5".
- **Swiping between tabs** (decided by Lars, 30 November 2026; built with Expo Router's swipeable tabs, which use the
  native pager `react-native-pager-view` through `react-native-tab-view`, approved by Lars the same day): the five tab
  screens sit side by side. A horizontal swipe on a tab screen moves to the neighbouring one, the screen following the
  finger; how far or fast it must go, and how it settles, are the system pager's. No wrap-around at the ends. "Pronto"
  screens are in the row like any other. The bar's active mark follows the pager: as the screen moves, the mark of the
  tab being left fades out and the neighbour's fades in (icon, soft pill or circle fill, and label), on the native side.
  What a screen reader hears changes when the screen it moves to is chosen. A swipe gives no haptic: the screen
  following the finger is the feedback, and a tick once the pager settles would come late. 🔒 **Tab screens have no horizontal gestures of their own** (no sideways scrolling, carousels, swipe-to-delete
  or horizontal drags), so the swipe always means "next tab". One exception: on Inicio the path inside its panel only
  scrolls up and down, and a sideways drag there does nothing (decided by Lars, 13 December 2026); everywhere else on
  Inicio (the hero, the panel's header, the Repaso and Contrarreloj buttons) the swipe changes tab. `FilterChips` wraps onto more lines. Screens opened over
  the bar (sessions, games, the sky) are not in the pager and keep their own gestures. If a tab screen ever needs a
  sideways gesture, it is weighed against the swipe then (§16). The screens are mounted with the bar and load when they
  come into view; Inicio's ambient animation pauses while it is not the screen in view. The pager holds 60 fps on the
  A22 (§6). Screen readers move between tabs with the bar.
- **Closing** (3 December 2026; the way out changed on 8 December 2026, phone check pending): every screen opened over another moves out the way it came,
  with its content on it (§6 Screens), and only then leaves the stack, because Android's own closing animation can start
  with the screen already emptied. A sheet (the language menu, editing the profile) fades out a little smaller while its scrim fades
  (`durationBase`, `easeExit`). With reduce motion both are a `durationFast` fade. A replace is not a closing.
- **Where it shows:** on the five tab screens only. Everything opened from them (session, sky, group, word detail, Perfil,
  Ajustes, onboarding, the placement test) opens over the bar and hides it, as screens open today.
- **Switching tabs:** pressing a tab slides the row to it, so pressing and swiping move the same way; the newly active
  icon does a small `springPop`; a light selection haptic. Pressing the active tab scrolls its screen to the top. With
  reduce motion a press does not slide: the screen fades in (`durationFast`), and the pop is dropped.
- **Android back** on any tab but Inicio goes to Inicio; on Inicio it leaves the app.
- **Night tabs** (11 December 2026, design/REDESIGN-2026-12.md): the five tabs are night screens in both schemes, so the
  bar is always the dark one. A screen opened over the tabs hides it as before.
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

1. Welcome: a headline and one line, "Empezar", a sign-in button for returning learners, and Lyra resting at the foot
   (redesigned 13 December 2026 from Lars's sketch; see "Welcome" below).
2. Your language (learner's language) → what you want to learn (target language). Only available pairs are listed.
3. Level: "Empiezo de cero" / "Sé algo" (changes how new words are met, not where the pack starts).
4. Session size: 10 / 20 / 30 items (default 20), with an estimate in minutes from typical pace.
5. First session: 3 new words, each in three rounds, through Aprender, as a guest.
6. Results: the summary (§14, Session results). Then the offer to create an account to keep progress
   ("Guardar mi progreso"), which can be skipped. Guest events move to the account when it is created.

**Built 26 November 2026, as decided with Lars** (steps 1 and 3 to 6):

- The app opens on onboarding until it is finished. A phone that already had answers when onboarding arrived counts as
  finished and never sees it.
- One screen with three steps, each fading in: welcome, level (two `ChoiceList` cards, "Empiezo de cero" already chosen)
  and session size (three cards, 10 / 20 / 30, 20 already chosen, with the minutes at 15 seconds an item). A back button
  over the picture and Android back go one step back; on the welcome, back leaves the app. Actions stay at the bottom and
  the content scrolls when it does not fit.
- **Look** (Lars's `Lyra-Onboarding-Expo` pack, 19 December 2026; art in `assets/onboarding/`). The same in light and dark: its
  own `onboarding` theme, violet night with the games' raised buttons, Jersey 10 for titles and big buttons.
  - **Welcome:** the valley and its observatory fill the screen; the pixel wordmark, one line ("Aprende {language} a tu
    ritmo, palabra por palabra."), Lyra resting (`MascotSlot` `home`, pose `resting`), then "Empezar" and "Iniciar sesión".
  - **Level, size and the test's intro** (`StepFrame` with `ValleyHeader`): the top of the same scene with Lyra on the grass
    (`curious`, `happy`, `listening`), melting into the night. The intro shows the test's length in words and in time.
  - **The test's result:** no Lyra (Lars: redundant there). The scene of the start's zone, as Home draws it, and a card
    "Tu punto de partida" naming the zone and the part as Home does, over up to four parts of that zone by their icons,
    the start one with a star.
  - Scenery and Lyra are decoration, hidden from a screen reader. The pack's buttons are not used as images: they are drawn,
    so they grow with the text. No settings button: there is nothing to set before the first session.
- Each choice is saved as its step is passed, so a learner who closed the app halfway resumes with it: at the size step,
  or, once the size was chosen, back in the first session.
- **First session:** an ordinary Aprender session of 9 items (12 with "Sé algo"), as a guest. Closing it (or Android back) returns to the
  size step; answers already given are kept. Its results have one button, "Seguir". Onboarding counts as finished as
  soon as those results show.
- **Account offer:** the Cuenta card ("Guardar mi progreso", with its terms and age checkbox and legal links) with
  `ghost` "Ahora no" at the bottom, which becomes `primary` "Listo" once signed in. Both, and Android back, go Home.
  Nothing before this step needs a connection. A build without Supabase settings skips the offer.
- **"Sé algo" takes the placement test** (Prueba de nivel, below; it replaced asking every new word before teaching it,
  27 November 2026), and its first session has 12 items instead of 9. A right guess among four is possible; the first
  review corrects it.
- Step 2 is skipped while there is one pair to learn: the level step says "Vas a aprender inglés." The picker comes with
  the second pair, together with filtering sessions, words, sky and stats by it.
- "Iniciar sesión" opens Cuenta, with its terms and age checkbox. Signing in there finishes onboarding.

### Prueba de nivel (decided and built 27 November 2026; on word groups since 28 November 2026)

> It replaces asking every new word before teaching it. The engine and data side is in `docs/ARCHITECTURE.md`
> ("Placement test"). Lars's decisions are at the end of this section. Not yet tried on the A22 5G.

**The idea.** "Sé algo" starts a short test. The result opens the word-group parts below the learner's level (§9). Their
words are not marked as known: each one comes back once, as a quick **check** mixed into ordinary sessions. A right check
counts as the word's first review. A wrong one turns it into a new word that gets taught. The learner skips what they
know without the app pretending they know everything below their level. Parts the test places earn nothing and their steps are skipped (§9).

**Flow in onboarding** (step 3, level):

1. "Empiezo de cero": nothing is opened by a test and nothing is checked.
2. "Ya sé algo" → **test intro**: what it is for, its length ("Unas 20 palabras", "Unos 2 min") and one tip: "Si dudas, toca
   «No lo sé». Así podemos ubicarte mejor." `primary` "Empezar prueba", `ghost` "Prefiero empezar de cero".
3. **The test**: about 20 items, one word per screen, in the Elige el significado layout (§14): the word in `wordHero`
   with its hint, four `AnswerTile`s and a fifth, quieter `ghost` "No lo sé" under them. **No `FeedbackSheet` and no
   right/wrong colors**: the tapped tile is acknowledged (a short press state) and the next word slides in, so the test
   is fast (about 5–6 s an item) and no mistake is held up in front of the learner. A wrong or "No lo sé" answer never opens the word's GameCard:
   nothing is taught during the test, which always runs to its end to measure the level. The `SessionHeader` shows progress
   only. Audio is not played by itself and the test does not need it, so it works with "Juegos de escucha" off.
4. **Result**: "¡Prueba terminada!", how many parts were opened ("Hemos abierto 12 partes que parece que ya sabes.") and
   how many words will be checked, the start point's card, then `primary` "Continuar" (to the first session; there is no step to choose the starting groups any more). A result at the very beginning says so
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

**The native splash** (Lars, 13 December 2026): the sky at the top of the splash art (`splashSky`, `#979DF4`) and
nothing else, the same in both of the phone's modes. It holds no picture because Android 12 and later keep only a small
circle of a splash icon. `tooling/native-art.test.ts` keeps `app.json` on `splashSky`. Only a release build shows it as it is, not Expo Go or a development build.

**The animation** (`SplashIntro`): from the first frame the app draws over everything Lars's full-screen pixel art of
Lyra asleep in a meadow, filling the screen and cropped at the sides on narrower phones (13 December 2026). When the first
screen is complete the native splash fades over `fast`, so she appears. Then `assets/images/lyra-splash.webp` plays once
(2.5 s): she sleeps, wakes and looks up. Then it all fades away (`base`) to the screen underneath. With reduce motion
nothing moves, it only fades. It takes every touch until it is gone. The WebP is made from
`Lyra-Splash-Screen.mp4` (60 frames at 720 x 1404, lossy quality 85, played once).

The app appears complete. The native splash stays until the first screen has everything it shows: on Home, every piece
has been read from the database (a piece that fails counts as answered, and shows what it shows when it fails); for
someone who has not started, the onboarding step is known. Nothing is seen popping in or pushing other things down.

It never hangs: 3 s after the fonts are ready the splash is let go whatever the state, the animation plays, and what is
underneath shows as it
loads (the loading line on the app's background, then Home's own loading states). If the database cannot be prepared,
the splash is let go at once, and the message can be read after the animation. Returning to Home is not part of this: it keeps what it showed and
changes only what is new.

### Inicio

Since 12 December 2026 Inicio is the Camino (§9) under the tabs' header (avatar and name, language, streak). The old Home
screen (the Aprender card and its day states, Lyra's line, the horizon) was removed; what Lyra says on Inicio is still to
be designed (`design/REDESIGN-2026-12.md`). From the top:

- **Zone card:** the zone in view, "n de m pasos" with its bar, and today's goal ("Meta: 14 de 20", or "Meta de hoy
  cumplida").
- **The path**, scrolling under the header and the card.
- **Actions** (13 December 2026): tapping the next node starts the session. **Repaso** and **Contrarreloj** are two
  48dp round buttons with their names under them, in the panel's bottom-left corner; each is left out until a word is
  taught, and Contrarreloj is muted under 10. What they count (weak words, record) is in the screen reader label only.
  The placement offer, while it is due (§14 Prueba de nivel), sits above them.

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
- **Where it shows:** the `StreakChip` in the tabs' header opens Estadísticas and appears once the learner has finished
  a first session, never before (no empty placeholder). Today's goal is a line in Inicio's zone card.
- **No loss on Inicio:** a broken streak shows "0" with the unlit flame, no message. Losing a streak is only ever
  mentioned on the results of the next finished session, and then kindly (§8).

#### Pixel-art Inicio (decided by Lars, 13 December 2026; header, scene, course panel and path built, phone check pending)

Target: `design/redesign/inicio.webp`, as close as possible. Art in `assets/home/` (a trimmed copy of the pack; its
layout grid is **428 × 704** dp; `assets/home/layout/` gives the positions of the pieces and the path's curves).

- **Scale:** the grid is scaled uniformly to the screen width (about 0.9 on the A22). A taller screen gives the extra
  height to the course panel (`scenery/tall-valley`). Pixel art at a non-integer scale can look uneven or soft: check on
  the phone before building on it.
- **Header and scene:** mountains and constellation, with Lyra in her `happy_lantern` pose (the art brings her grass, the
  lantern and the emphasis marks; Lars, 13 December 2026); avatar with rim, name with chevron, **streak only**
  (no gems or balance); a speech bubble beside her. All text is i18n and Nunito Bold, its colors theme tokens.
- **Course panel:** fixed in place, showing the zone in view: book, zone name, "n / m partes" (completed parts of the
  zone) and the pixel meter. Today's goal stays as a second line under the zone name until it gets its own place. The
  frame is cut into a header, a stretched middle and a bottom (`assets/home/progress/panel-*.png`).
- **Path:** scrolls **inside** the panel over the valley, one winding Skia line through round pixel nodes: current (amber
  glow and rays), done (check), not reached yet (padlock). 🔒 Nothing locks: the padlock is only the look; tapping any
  node still opens it. Review nodes use the same circle; the crossroads stays as today.
- **The line** repeats the reference's route every six nodes (`camino-geometry.ts`), drawn by Skia, so it needs no art.
  A node not reached yet is dimmed (Lars, 13 December 2026: all nodes looked alike).
- **One scene per zone** (Lars, 13 December 2026): valley, enchanted forest, astral summit, in that order. The scene stays
  put behind the path and the next one fades in over it when the zone in view changes; the panel names the zone after it
  ("Valle celeste", "Bosque encantado", "Cumbre astral").
- **Built so far (13 December 2026):** the scene stays put behind the path, its sky color carrying on above it. The pack's sparkles on the line and the
  rays on the current node are not drawn yet, and `scenery/tall-valley` is not used.
- **Actions:** tapping the current node starts the session (the docked "Empezar" button goes). Repaso and Contrarreloj
  become two icon buttons (48dp, labelled) in a corner of the screen. They sit in a night box that stands out from the valley.
  When the next step is scrolled out of view, a gold "Volver" button in the same kind of box, bottom right, scrolls back to it
  (Lars, 13 December 2026).
- **Header controls (Lars, 13 December 2026):** the language switch lives behind the name's chevron; the gear opens Ajustes, a screen of
  its own with Estudio, Sonido y vibración, Créditos and the version (decided by Lars, 15 December 2026); Perfil keeps the
  avatar, the stat tiles, Estadísticas, Prueba de nivel and Cuenta. The language switch shows the language's flag, and the
  streak chip opens a sheet (`/streak`) with the week and a way on to Estadísticas. **Open:** today's goal and the placement offer have no place in the mockup.

### Language menu (decided with Lars, 1 December 2026; sketch "Menú de idiomas"; pixel art, 13 December 2026)

How the learner sees which language they are learning and changes it. Today there is one pack, so the menu shows it and
the languages still to come; choosing another language arrives with the second pair (Building it, below).

**The switch in the tabs' header** (Lars, 13 December 2026; it replaced the flag chip): the learner's name with a small
pixel chevron beside the avatar, at least 48dp tall (🔒 `touchMin`). No flag or language name in the header.

- A screen reader hears one button: "Idioma: inglés. Toca para cambiar de idioma." The chevron is decoration; the name
  comes from the language's code (`languages.<code>`), never from the flag.
- Press: the press-down (§4) and the selection haptic, then the sheet opens.

**The flag is data.** A flag belongs to a country and a language does not, so the code never maps a language to a
country: each pack names the flag it shows (a key the app knows, like a group's `icon`). The en-es pack shows the **United
States flag**, because its recordings are US English (Lars, 1 December 2026). English is one target language with one
accent; there are no separate US and UK packs. The flags are Lars's pixel art (`assets/languages`), 42×28 on the pack's
grid, and only the menu draws one.

**The sheet.** Its own route over Inicio (`/languages`): the screen is see-through and fades in with the `scrim`, and the
sheet settles in like the feedback sheet (with reduce motion only the fade). **Always night** (Lars,
13 December 2026): Perfil's violet palette and Nunito in both themes, on the pixel panel, whose grab handle is part of
the art; behind the title, the mountains and the globe on its books, placed on a grid 420 wide. It closes with a drag
down on the top 48dp (120dp, or a fast flick), a tap on the scrim or Android back, and pressing the current language
closes it too; closing fades the whole screen out. Nothing in it animates on its own.

- **Title** "¿Qué quieres aprender?" in `title` (it shrinks before it would split a word, as screen titles do), then "Desde español" (the learner's language, from
  `languages.<code>` through a `{{language}}` placeholder), so a learner of another language reads their own.
- **Aprendiendo:** a section label, then one row per language this learner has started, current first. A row is the
  flag, the name, and under it a small star with what that language holds ("142 estrellas · 3 grupos", plural keys). The
  current one sits on the lit card with a pixel check; its screen reader label adds "seleccionado". Today this is one row.
- **Próximamente:** a section label, then one row per language planned for this learner's language, ruled apart. The flag
  is at half strength, the name greyer, and a **pixel lock** on the right (Lars, 13 December 2026; it replaced the
  "Pronto" chip). The rows cannot be pressed, and like the "Pronto" screens (§13) they promise no date and ask for
  nothing (no "Avísame"). A screen reader hears "Francés, pronto".
- **Which languages are "Pronto"** is content, not code: a list in `content/` per learner's language (target language
  code and flag), `content/upcoming-languages.json`, built into the app. Only languages we actually plan go on it; with
  an empty list the section is not shown. For Spanish speakers (Lars, 1 December 2026): portugués (Brazil's flag, 13
  December 2026), francés, italiano and alemán, in that order.
- **Long text:** names and the line under them wrap and never truncate; rows grow. The sheet is at most 85% of the screen,
  and everything under the handle scrolls, title included, so every row can be reached at the largest text sizes.

**What belongs to a language** (decided by Lars, 1 December 2026). The **streak is the learner's**: sessions in any
language count toward the same days (as already built). **Everything else follows the chosen language:** Aprender and
Repaso, Contrarreloj and its records, the path and its stars, the group screens, Palabras, the daily goal's
count (today's rated answers in that language) and the stats. Misiones is still open (§16).

**Building it.**

1. **Now:** the switch and the sheet, with the en-es row as the current language and the "Pronto" list. The flag key
   on the pack and the "Pronto" list in content come with it.
2. **With the second pair** (it needs `docs/ARCHITECTURE.md`, Pack distribution): pressing another started language
   makes it the current one, a local setting, and Inicio and the other tabs show that pack (the content fades as on a
   cold start's reveal; nothing reloads the app). A planned language becomes a row that can be chosen; choosing one for the
   first time downloads its pack and runs its start (§14 Onboarding: the placement test). Offline,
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
  - A word Aprender would not ask today is practice only: it moves no star, moves nothing on the path and does not
    count for today's goal. The learner is told this once, on the results, never during the session: the session itself
    looks and feels exactly like Aprender's reviews (same header, games, feedback and haptics).
  - Copy (es): the results' title "Repaso completo"; when any answer was practice only, one caption under the score,
    "Las palabras que aún no tocaban se practican sin contar para la meta ni el camino."; the second button "Repasar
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

### Pixel look of the games (decided by Lars, 13 December 2026; built, phone check pending)

Targets: `design/redesign/games/01–14` (a 390 × 844 canvas), as close as possible. Art in `assets/games/`, a trimmed copy
of Lars's pack (`Lyra-Minigames`), copied in by the pull request that first draws each piece. Only the look changes: what
each game asks, rates and stores, its hints, "No lo sé" and "Ahora no puedo escuchar" stay as written in its section.

- **Scene:** every game is a night screen (§2) over the pack's valley, pines and observatory at the bottom, pixel clouds
  and amber twinkles, dimmed to 45% over the night color so it never competes with what is on it (Lars, 13 December
  2026); the `compact` scene (no foreground) where the keyboard or a tall board needs the room (Ordena la
  frase, Escribe la palabra, Escucha y escribe). The foreground anchors to the bottom corners on wider screens.
- **Header:** the close X, the pixel progress track and fill, and "n/total" in amber (items answered over the session's
  items). Contrarreloj: an amber fill that empties with the clock, then the timer icon with the seconds left and the
  trophy with the score.
- **Prompt:** an emblem between two ornament lines (book for reading games, headphones for listening games, hourglass for
  Contrarreloj), then the instruction in cream-white. The word or sentence asked is in `#FFEBC9` cream; answers in
  `#FFF8F3`; secondary text (a translation, "Tu respuesta") in lilac `#D9C8F7`. These colors, and the button text `#29164C`, become
  tokens in `src/ui/theme` (no literal colors in code).
- **Buttons:** the pack's raised pixel buttons, drawn in code from its SVG values (gradient face, edge, lip) so they
  grow with their text: answer tiles
  (default, selected, correct in green, wrong in rose), match tiles, word tiles for Ordena la frase, the binary No / Sí
  pair, and the primary lilac button ("Comprobar", "Continuar") with dark text `#29164C`. Tiles keep §11's rules (fixed size in every state, 48 dp minimum, long text wraps).
- **Fields:** the focused input frame for typing games, the blank line of Completa la frase, the dashed word slots and the
  answer line of Ordena la frase, the pair card and its divider for Sí o no.
- **Audio:** the round audio button (medium beside a word, small beside "Escuchar"); listening games put it between two
  wave halves that can move on their own.
- **After an answer:** the `FeedbackSheet` becomes the pack's dark panel at the bottom, with Lyra standing on its
  top edge at the left: the app's animated `happy` pose after a right answer, `curious` after a wrong one (Lars; not the
  pack's still sprites), hidden before the answer. Its title is green ("¡Muy bien!") or rose ("Casi…"), the line under
  it explains, and "Continuar" is the primary button.
- **Font:** Nunito Bold for all of it (§3).
- **StreakFlame** (Lars's pack, 14 December 2026): the flame shows how long the streak is: grey at 0, orange from 1 day,
  rose from 7, violet from 30, blue from 100, white and gold from 365. The same on Inicio, Mi perfil, Estadísticas and the
  streak screen; in that screen's week each day shows the flame the streak had reached then, grey without a session, and
  only today's burns. Achievement medals keep the orange one.
- **Order of work (Lars):** the shared pieces first, shown on Elige el significado (02, 12, 13); then one pull request per
  game: Elige la palabra (03), Escucha y elige (06), Completa la frase (04), Word Match (01), Ordena la frase (05),
  Escribe la palabra (08), Escucha y escribe (07), then Contrarreloj (09–11). The quick check and the placement test take
  Elige el significado's look with it.
- **Palabra nueva** (14): the card a new word opens with. The emblem and "Palabra nueva", the word with its audio
  button, its translation (other translations and the hint small under it), and a panel with the example and its
  translation, the word picked out in amber in each where it appears as written, over "Escuchar" and "Lento". "Seguir"
  with an arrow sits at the bottom. A word's page in Palabras shows the same word and example (Word page, below).

### Word page (Lars, 15 December 2026)

One word, opened from Palabras. A night screen with the games' scene and pixel look: a pixel book and "Palabra" with the
close X at the end; the word, its audio, translations, hint and example panel exactly as on Palabra nueva; then the
word's state (the pixel star of Aprendiendo, Familiar and Dominada; Nueva keeps its outline icon) with the next review
at the end of the row; then "Historial", a panel with one row per answer between thin dividers (date over the game's
name, and the pixel check or X with "Acierto" or "Fallo"). The state's star and the first three marks pop once, one
after another; nothing moves with reduce motion.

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
tiles go dim, and the right tile is revealed. The `FeedbackSheet` then settles in with the word, its translation and
audio; "Seguir" ends the round. Recognition game: it never earns Easy.

- **Used for:** new words (right after their GameCard) and retries (the easier game after a mistake, §14 Session). Reviews
  go to Word Match until a harder game exists.
- **One try:** the first tap is the answer, rated like any first attempt; the wrong tile is not retried inside the round.
- **Options:** 4 when the pack gives enough other words, fewer otherwise. A distractor never shares a translation with
  the right answer, and no two options read the same, so there is exactly one right tile.
- **Text:** a translation list ("guardar / ahorrar") is one tile; tiles keep their fixed size in every state (§11).

### Completa la frase (third game)

One word per round: its example sentence with the word blanked out (`sentence` type, the blank is "_____" to the eye and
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

One word per round: "¿Qué palabra es?", what the word means in the learner's language (large, cream, centered), and four terms as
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

One word per round: the first translation (large, cream, centered) with the word's hint under it, and a text field for the system keyboard, with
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

The layout joins the two games it comes from: the prompt "Escribe lo que oyes." under the headphones, the big audio
button between its waves (as in Escucha y elige) where Escribe la palabra shows the translation, "No lo sé" and
"Ahora no puedo escuchar" in one row so both stay above the keyboard, then the same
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

- The emblem and "Ordena la frase.", then the example's translation in the learner's language (`sentence` type, cream,
  centered), the clue. Nothing in the target language is on screen before the first tap except the tiles.
- **The answer line:** where placed tiles go, left to right in reading order, wrapping onto more rows as needed, over one
  solid line (`border`) that is there before the first tap. The sentence's closing punctuation (". ? !") sits fixed after
  the last slot; it is never a tile. Opening punctuation ("¿", "¡", for target languages that use it) sits fixed before
  the first slot. Tiles on the line are lit (the raised `selected` face); one the hint placed also carries a small lock.
- **The tile bank**, within thumb reach: the tiles, shuffled, wrapping onto rows. A placed tile leaves its dashed outline
  behind as an empty slot (`surfaceSunken`, no text), so the bank never reflows while the learner is aiming (as matched
  tiles keep their space in Word Match).
- "Comprobar" (`primary`, full width) and "Pista" (`ghost`, with a four-pointed star) at the bottom.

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

**Pixel look (Lars's reference, 15 December 2026).** Contrarreloj's screens stand on the racetrack of its session intro
(`NightScreen`, `look="race"`: the loop as wide as the screen on its bottom edge, `contrarrelojSky` above it, `raceShade`
over it), in the games' theme. Decided with the reference: the run itself keeps its layout and gets the racetrack behind
it; the results count the score up from 0 in pixel digits, their cards rise one after another and today's flame lights
last; the start count is "3, 2, 1, ¡Ya!" in pixel digits; the reference's Lyra `happy` and `celebrating` are used here
only, the other screens keep theirs. All of it is built: the setup, its locked state, the run with its count, and the results.

**Before a run (`/contrarreloj`).** The stopwatch (plays once) over the title, the pixel X top right, then two choices and
one primary action:

- **Reloj:** "60 segundos" (with the clock icon) or "Recarga" (with a bolt glyph) (a `SegmentedControl`, §11), and under it
  the clock's one line.
- **Formato:** "Sí o no", "Elige entre 4" or "Une las parejas", each a raised row with a check box, a one-line description
  and, at its end, the personal record for that clock and format in amber over "Récord" (or a dash over "Sin récord" before
  the first run). Rows grow with their text.
- "Jugar" (`primary`), under the rows. The last clock and format chosen are remembered on the phone (a local setting, not synced).
- **Locked** (fewer than 10 taught words): Lyra reading over a card, "Contrarreloj bloqueado", "Aprende 10 palabras para
  desbloquear este desafío." and "Ir a Palabras" (`primary`).

**The run.** A night screen like any game (Pixel look of the games), its cards asking under the hourglass, with:

- **A start count** "3, 2, 1" in pixel digits (`PixelDigits`) and then "¡Ya!" for `durationCountGo`, before the clock
  starts, under "Prepárate" and over the mode ("Sí o no · 60 segundos"), with the pixel X top right. Each drops in and pops
  (`springPop`; a `durationFast` fade with reduce motion). The words are planned during it, so the first one appears with no
  wait. While the run is still loading ("Otra vez"), the stopwatch stands there with "Preparando la partida…".
- **The intro** draws only the stopwatch and the mode over the run's own racetrack: one video from the intro to the results.
- **The clock and the score** share one raised panel beside the pixel X. The racetrack dims (`raceDim`, a `durationSlow`
  fade) while the cards are on screen, so they stand clear of it (Lars, 16 December 2026).
- **An answer that could not be stored** ends the run on Lyra puzzled over a card: "No se guardó tu última respuesta", "Tus
  respuestas anteriores están guardadas. Vuelve a empezar la partida para continuar." and "Volver".
- **The clock:** a thin bar across the top that drains on the UI thread, with a timer icon and the seconds left beside
  it in tabular figures, both in amber (`starText`). In the last 10 seconds the seconds grow from `bodyStrong` to `title` and the bar gives one
  soft pulse a second (none with reduce motion). No new color: `correct`, `wrong` and `hint` stay reserved for answers
  (§2). No ticking sound and no vibration per second. On the Recarga clock, time won or lost shows as a small "+2" or "−3" that
  floats from the bar and fades (`durationFast`; shown at once and faded with reduce motion).
- **The score:** right answers so far, top right beside a trophy, in `title` with tabular figures. A run of right answers shows a small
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

**Results.** On the racetrack, one centered block: "Contrarreloj" in small capitals, Lyra, and the score in `PixelDigits`
counting up from 0 (`durationCountUp`, a dozen steps; at once with reduce motion) over "palabras", read as one sentence.
Lyra celebrates a record, is happy otherwise, is puzzled after a run ended early and loves a streak milestone. After the
count, each arrives a moment after the one before:

- **The record**, beside a trophy in `starText`: "¡Primer récord!", "¡Nuevo récord!" or "Tu récord · 41".
- **What the run completed**, one panel with a row for the quest and one for the achievement: the kind in `starText` over
  its name. With this panel and the streak's both on screen, Lyra stands beside the number.
- **The streak** (a finished run counts for it): one panel with the streak in words (a milestone says its own line) over
  the week, a pixel flame per day studied and a dot for the rest. Today's flame lights last.

A run ended early shows its score and one panel instead: "Partida sin terminar", "Esta partida no cuenta para el récord ni
para la racha.". Buttons: "Listo" and "Otra vez" (same clock and format, a new seed). Milestone haptics follow §7: one
"session complete" haptic, and a new record never adds a second one.

**Copy (es, first version, reviewed with the rest before the closed test):** card "Contrarreloj" / "¿Cuántas palabras
sabes en 60 segundos?" / locked "Aprende 10 palabras para jugar."; setup "Reloj", "60 segundos", "Recarga", "Formato",
"Sí o no" ("¿Es la traducción correcta?"), "Elige entre 4" ("Una palabra, cuatro opciones."), "Une las parejas"
("Cada palabra con su traducción."), "Récord: {{count}}", "Sin récord", "Jugar", for the Recarga clock "Cada acierto te da más tiempo."; run "Terminar", "Sí", "No";
results "Contrarreloj", "palabras", "Partida sin terminar", "¡Primer récord!", "¡Nuevo récord!", "Tu récord · {{score}}", "Listo", "Otra vez". The word detail's history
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

There is no theme setting: the app is dark (§1, rule 6; the Tema card of 29 November 2026 was removed on 13 December).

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

**The look (13 December 2026, Lars's mockup).** The streak, missions and summary screens share one look (`NightScreen`
look `results`): the games' Nunito palette with a solid violet button (`resultsTheme`), a sky that runs from the mountains'
top color to violet (measured on the mockup; the mountains' base fades into it), and a tall forest (`Lyra-Motion-V1-Forest`, 1170 × 624) swaying along the bottom, behind the content and buttons. Each starts with `ResultsHero`: the title between two
four-pointed stars, then a 256dp pixel-art Lyra over the mountains with the moon at her left. Cream cards (`paper`) with a
lilac lip carry what was won. Everything in motion is from `Lyra-Motion-V1` (`MotionSprite`): the icons draw themselves
once (the flame keeps burning), and reduce motion or slow frames show their PNGs (§6). The mountains' loop (1284×588,
60 frames) is the heaviest; the A22 decides whether it stays. Contrarreloj's results keep their own screen.

**1. The streak screen.** Only on the **first finished session of a local day** (`DayResult.firstOfDay`: no
`study_sessions` row of that date before it; onboarding's first session included). Later sessions the same day go
straight on. A night screen (§2) that fades in over the games:

- Title "¡Sigue así!". Lyra is `2-happy`, or `1-celebrating` on a milestone (7, 30, 100, 365). A restart is as happy
  as any other day (§10: never sad at the learner).
- The pack's **flame** (48dp) beside the **days** in `wordHero` gold, and "días de racha" in `heading`. The day before
  shows first and today's count pops in (`springPop`) 0.7 s later; on day 1 there is nothing to count.
- One line: the one of its own for a first day, a restart (naming the best streak) or a milestone (copy §8), else
  "Mañana puedes sumar otro día." Never guilt (§1, principle 7): no loss is ever shown here.
- The week (`WeekPanel`, §11) in a panel: today's column framed in gold with its flame burning, other counted days
  still, days without a session, gone by or to come, at 30%.
- **The reminder offer** (below) sits under the week, once. "Seguir" is the one `primary` button, pinned at the bottom.
- The only haptic is the existing "session complete" one, or "milestone" on a milestone day (§7).
- A screen reader hears one sentence: "Racha de 4 días. Esta semana: lunes, martes, miércoles, jueves".

**2. The missions screen.** Whenever the session **completed** a daily or weekly quest or unlocked an achievement (the
`Completed` of §14 Misiones, worked out with the sky before the results appear, waiting at most 1.5 s), in any session, not
only the first of the day, since a quest can be completed by a later one. So the results do not wait for the whole
history, its cards are worked out in the background once per run of the app, from Home or the session, a few answers
at a time between frames (`warmQuestHistory`), and the calculation reuses them. A night screen:

- Title "Misiones y logros", Lyra `2-achievement`, then "¡Lo lograste!" in gold and how many were completed
  ("Completaste 2 misiones y 1 logro.").
- One cream card for each, coming in one after another (120 ms apart, after 0.5 s): a 40dp icon (book for a day's quest,
  dumbbell for a week's, flame for a streak achievement, trophy for the rest), the kind, the title, and a check at the
  right that draws itself. **A day's quest also has its bar** (green, "15 / 20"): it shows how far the quest was when the
  session began and fills to
complete 0.45 s after its card has come in, the count going with it (at once with reduce motion). A week's quest and an
  achievement have no bar. Progress that did not complete anything is not shown here.
- "Seguir", pinned. Nothing completed, no screen.

**3. The summary (redesigned 13 December 2026, Lars's mockup; built, phone check pending).** **Always**, with the buttons
pinned at the bottom. From the top, leaving out what is zero or absent:

- **The verdict** as the title: "¡Impecable!" when every first attempt was right, "¡Buen esfuerzo!" under 60%, else
  "¡Bien hecho!" (fewer than 3 words are not judged). Lyra is `2-reading`, or `2-love` while the reminder is offered.
- The session's name in `label` ("Sesión completa", "Repaso completo"), and a Repaso's practice note under it.
- **The gain:** "+5" in `wordHero` gold and what it counts in `heading`: the new words, or the words that moved up when
  none are new.
- **Stat cards**, side by side, one under the other at large text: an icon, the number and its name. "Aciertos" (target;
  the share of words right at the first attempt, rounded down) and "Subieron de nivel" (stairs; only when the new words
  took the big number).
- The reminder offer when no streak screen carried it.
- **Buttons**, pinned in a row, **large** (64dp, `bodyStrong` type, the colors unchanged): "Otra sesión" (`secondary`;
  "Repasar otra vez" after a Repaso) and "Listo" (`primary`); a guided session (onboarding's first) has one, "Seguir".
- No score ("7 de 10"), no streak block and no week strip: the streak has its screen. The summary scrolls above its
  buttons at large text.

**Contrarreloj's results** have their own screen (§14 Contrarreloj, Results).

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
>
> **Pixel art (13 December 2026, decided by Lars; in milestones; the hero is built, phone check pending).** Palabras follows
> the reference in `lyra-packs/Lyra-Palabras/` (the pack, not shipped; 428 × 704 grid). (1) Hero: Inicio's mountains and
> constellation, Lyra in her `reading` pose (it brings her meadow, books and lantern), and her speech bubble, shared with
> Inicio (`src/ui/night-hero.tsx`); a search hides it. (2) The rows sit in Inicio's pixel frame
> (`src/ui/pixel-panel.tsx`); its header holds the title and a magnifier button that
> opens the search (no state filter; Lars, 13 December 2026); the hero stays until something is typed (Lars, 13 December 2026), and
> closing clears them (built, phone check
> pending). (3) Pixel topic rows: the group's pixel icon on a tile, name, words, the share of
> its words already learned (past New; Lars, 13 December 2026) with the pixel meter, and a chevron; the tile colors take turns
> down the list (built, phone check pending). Every row is the same height: a long name keeps its size and is cut with an ellipsis. Behind the
> list, and on Inicio around the panel, the night is
> flat (`flatSky`), the tab bar's fade included, and the hero's scenery fades into it (Lars, 13 December 2026). (4) Her bubble's line changes with progress (`lyraLine`): everything learned, else
> the topic with a step's words or fewer left, else how many are learned, else "Explora todas las palabras" (copy approved by Lars,
> 13 December 2026). No gems.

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
  it replaces the same day's "no percentage" decision). Learned means right on two different days, as for the first star (§9), so none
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
- **A group with no open part and no studied word** has its blob in `surfaceSunken` with the icon as an outline in the
  category color and no stars, the name in `textMuted`, no number. **A group with studied words counts as started** (decided by Lars, 1 December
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

#### Pixel-art Perfil (decided by Lars, 13 December 2026; built, phone check pending)

Perfil and the screens it opens take the pixel look, from Lars's reference. What the rows do, the states, the data and
the accessibility rules below stay as they are; only the look changes.

- **Always night**, violet, like Inicio and Misiones. The base is `#281353`; the colors become tokens in `src/ui/theme`.
- **Font:** Nunito Bold for all of it (§3).
- **Top bar**, fixed while the screen scrolls: "Mi perfil" centered, a pixel X at the right that closes.
- **Header:** the cabin banner (`assets/profile/cabin.png`, full width, 2.5 : 1) replaces the gradient band and the drawn
  stars. Its top and bottom edges fade into the sky. The avatar, about 36% of the screen width, sits centered on it inside the gold pixel ring; under the banner the
  name and "Aprendiendo … desde …". The avatar and the name still open the editing sheet. The pencil badge goes, as the
  reference has none; the avatar button keeps its "Editar perfil" label.
- **Stat tiles:** flame and racha, open book and palabras, side by side with a lilac border.
- **Sections:** violet cards with a lilac border under a Nunito heading; each row has its 40dp pixel tile in place of the
  drawn icon (the flame, book and chevron are the ones Inicio and Palabras already ship). Segmented controls are lilac-bordered
  pills with the chosen option filled violet; switches are violet with a white knob.
- **Foot:** the version, then the forest (full width, transparent). Every Perfil screen ends with the forest, at the
  bottom of the screen when the page is short, over a violet sky that glows low (`profileSky`).
- **The other screens** (Estadísticas, Cuenta, Nivel, Créditos, the editing sheet) have no reference: they use this
  screen's background, top bar, cards, rows and font.
- **Estadísticas** (Lars's reference, 13 December 2026): the streak on a lighter violet card with a big flame and
  sparkles; the week's bars under "Esta semana" and the gold total, today's bar orange and an empty day a line; Aciertos
  and Recuerdo side by side, each with its picture; "Tu vocabulario" with the books, a bar of Dominadas, Familiares and
  En aprendizaje, and a row for each. Words not started are not listed.
- **Cuenta, signed in** (Lars's reference): the learner's own avatar with the gold ring between two clouds, their name
  and address; a card with a green check that says the session is on; "Privacidad y condiciones" with a row per page;
  Cerrar sesión, with what happens to the progress under it; Borrar cuenta in pink.
- **Prueba de nivel** (Lars's reference): a landscape with the moon and the observatory, its edges melted into the sky;
  "¿Por dónde empezar?"; a card "Cómo funciona" with three steps, each with its picture, naming the language being
  learned; a light lilac "Empezar la prueba" and "Ahora no", which goes back.
- **Créditos** (Lars's reference): a lantern beside "Detrás de Lyra"; a card per word pack and one for the app, one
  open at a time (the first pack at first), each source with its attribution word for word, its license as a badge and
  a button for the source and for the license.
- **Motion** (Lars's motion pack, 14 December 2026). Behind every Perfil screen the stars twinkle in three layers and two
  clouds cross slowly. Estadísticas: the streak's flame, drawn large, its sparkle, and the week and word bars
  filling on entry. Cuenta: its own two clouds cross every 30 s instead, and the sparkle twinkles. Prueba de nivel: the
  stars over the landscape twinkle. Créditos: the lantern's light breathes and the arrow turns. A row's tile sinks a
  little more than its row when pressed. The forest, the cabin, the moon and the landscape stay still. All of it is
  ambient (§6): it stops out of view, with reduce motion and below 45 fps.
- Art (`assets/profile/`): provided by Lars (`content/LICENSES.md`). Pixel tiles stay at whole multiples of their grid
  where the screen allows; check crispness and large system text on the A22.

Stats (words by state, accuracy, retention, this week's answers, best streak), settings (session size,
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
- **Two stat tiles** overlap the band's bottom edge (-18dp), `surface` at `elevation1`, `radiusLg`: **racha** (days),
  **palabras** (words at Familiar or Dominada). There was a third tile, **llaves**, until 11 December 2026. Numbers are `title` with tabular figures; the label is
  `caption`. Each is derived from events and sessions like every stat (CLAUDE.md), and each is one accessibility element
  ("12 días de racha"). Pressing racha opens Estadísticas, palabras opens Palabras.
- **Sections of rows**, each a `surface` card (`radiusXl`, `elevation1`) under a `label` heading in `textMuted`. A row is at
  least `listRowMin` (56) tall: a 32dp tile with an icon in a category `tile` tone (`onTile` icon), the title in
  `bodyStrong`, an optional `caption` note, and on the right a switch, a `SegmentedControl`, a value or a chevron. Rows
  with a switch toggle on the whole row. The tile tones are decoration only and never carry meaning on their own.
  1. A card of one row: **Estadísticas**, with "Racha, aciertos y tus palabras" as its note (`/stats`). The note is fixed
     text: showing the accuracy here would read every answer ever given each time Perfil opens.
  2. **Estudio:** Meta diaria (the 10/20/30/50 `SegmentedControl` under the row's line), Recordatorio (the switch, with its
     permission, time and refused-permission states exactly as in Recordatorio diario below, expanding under the row),
     Juegos de escucha, Audio de palabras nuevas.
  3. **Sonido y vibración:** Sonidos, Vibración.
  4. **Tu cuenta:** signed out, a `primarySoft` card (not a row) with "Guarda tu progreso", one line ("Entra con un código
     por correo y recupéralo en otro teléfono. Sin contraseñas.") and a `primary` "Entrar" button; signed in, one
     row with the address and a chevron. Both open Cuenta (§14 Cuenta), unchanged.
  5. **Más:** Prueba de nivel (`/level`, "Descubre por dónde empezar") and Créditos (`/credits`).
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

Signing in is optional and never needed to study. It uses an emailed code, never a password. Google and Apple sign-in
are not offered (Lars, 13 December 2026).

**The sign-in look** (Lars, 13 December 2026, from his sketch; art in `assets/auth/`). The same wherever the form is
shown (Cuenta while signed out, which is what "Iniciar sesión" on the welcome opens, and the end of onboarding): a night
sky in both themes with clouds, Lyra sitting
alert and large (pose `curious`, `home` size; on the address step only, not over the code), a centered title, lilac-edged fields and a lilac
button, and a forest at the foot. The title is "¡Volvamos a aprender!" in Cuenta and "Guardar mi progreso" at the end of
onboarding, where nobody is coming back yet. Opened from the welcome, it has "¿No tienes cuenta? Regístrate",
which goes back there; there is no separate sign-up, since one code both creates an
account and signs in. Cuenta keeps its close button; signed in, it keeps the
Perfil look. The terms and privacy links sit inside the
checkbox's sentence (from his second drawing, `lyra-packs/Lyra-Auth/Redesign`), an inline-text exception to the 48dp target.

- **Signed out, address:** the title, one line saying a code is coming and there are no passwords, a
  `TextField` with a mail icon for the email, a `Checkbox` ("Tengo 13 años o más y acepto los Términos de uso y la Política de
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
  `secondary`, a note that signing out saves the progress to the account and takes it off this phone (if it cannot all
  be saved, the learner stays signed in unless they confirm losing the rest), and
  the same two legal `ghost` buttons, and "Borrar cuenta" as a `ghost` button that opens the deletion flow below.
- **Errors, in words under the field:** not an address, a code with missing digits, wrong or expired code (asking for a new
  one), too many codes, no connection (the request got no answer), the server failing or being slow (it answered with an
  error), and anything else. A request in flight turns the button's label into "Enviando…" or "Comprobando…" and a
  second tap does nothing; what was typed is kept.
- **Unavailable:** if the app was built without its Supabase settings, one line says sign-in is not available. Study is
  unaffected.

An address Lyra has not seen creates the account with the same code. Learners signed in before the checkbox existed are
not asked (§16).

Once a code works, the first sync of that sign-in plays on its own night screen, "Recuperando tu progreso" (below), before
the card shows the signed-in state.

### Recuperando tu progreso (after signing in; decided with Lars, 9 December 2026; pixel art by Lars, 15 December 2026; built, phone check pending)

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

**Layout:** Lars's pixel-art reference (`Lyra-Sync-v2`, 390 × 848): the sign-in's night (`signIn` theme, Nunito) with
its own picture of clouds and forest stretched to the screen and twinkling stars over its top fifth, one column from the
top: Lyra's animated pose in a 288 × 224dp frame (smaller on a narrower phone), a title, its line, the phase's card, and
the button at the bottom over the safe area. The art is built from Lars's sheets by `tooling/sync-art/build.swift`,
scaled up by whole pixels so it stays crisp; reduce motion and a slow phone show each piece's rest frame (`MotionSprite`). It fades in over the screen it opens on (§6, "In another's place") and closes back to it: Cuenta then shows
"Sesión iniciada", and the end of onboarding offers "Listo". With reduce motion both are the usual `durationFast` fade.
Each phase fades in over the one before (`durationBase`) as the title changes.

| State | Lyra | Title (draft) | Below it |
| --- | --- | --- | --- |
| Bringing | reading, with a lantern | "Recuperando tu progreso" | "Lyra está reuniendo tus estrellas." and the three steps in a card |
| Done | happy | "¡Todo en su sitio!" | "Ya puedes seguir donde lo dejaste.", two cards (words known with the book, the streak with the flame), then the `primary` button "Seguir" |
| Offline | asleep, under a struck-out cloud | "Sin conexión" | That the account is ready and this phone's data is safe; that the rest syncs when the connection is back; "Seguir" |
| Stopped partway (any other reason) | asleep | "Ahora no se pudo" | That the account is ready, this phone's data is safe and the rest comes with the next sync; "Seguir" |

- **The steps are the sync's own, never a made-up bar (principle 1):** "Respuestas" (terms and events), "Racha y partes"
  (placements, sessions, opened parts) and "Perfil". Each is waiting (an empty ring), running (the pixel spinner) or done (a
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
- **Offline or not:** the pass says whether it stopped because the phone could not reach the server (`isOfflineError`,
  decided with Lars, 15 December 2026). Only then does the screen blame the connection.
- **Copy:** the strings above are drafts for the native-speaker review (§16). At most one exclamation mark: the done title's.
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

Order of events: the request is recorded on the server, the code is sent and checked, the server confirms it will delete
(a code from the last 5 minutes, asked for in order to delete), the photo is removed, the server deletes the account, then this phone is cleaned in one transaction, then it signs out. If only the phone cleanup fails, the same
button finishes the phone without asking for another code. This step has no `primary`: the `danger` button is the
action, and "Cancelar" stays `ghost`.

### Misiones (decided by Lars, 29 November 2026; built; pixel redesign decided 13 December 2026, built; phone checks pending)

Short goals that are all learning, so there is a reason to open the app beyond the streak. The data and the rules behind
it are in `docs/ARCHITECTURE.md` (Misiones). The first version rewards nothing but the quest itself: no gems, no prices,
no chests (§9's "no random rewards" holds here too). Mature tone (§8): no guilt, no ticking countdown, no "you missed it".

The pixel redesign follows Lars's reference (`design/redesign/misiones.webp`), without its reward column: there is
nothing to reward.

**The screen** (the Misiones tab, a night screen like the other tabs): **Lyra's hero**, fixed, and under it the pixel
panel (`PixelPanel`, as on Palabras) with three tabs in its header and the chosen tab's content scrolling in it. The
screen pads its bottom for the floating bar (§13). No timer anywhere.

**Tabs:** **Diarias** (a calendar), **Semanales** (a calendar with a star) and **Logros** (the trophy), at least 48dp
tall, on the games' raised colors (`selected` for the one shown, `idle` for the others). The screen opens on Diarias.
At a large font the icons are left out. Tabs are pressed, not swiped: a sideways swipe still changes the app's tab (§13).

**Diarias and Semanales:** in a framed box, "Progreso diario" (or "semanal") with "2 / 3", a bar, and under it, small,
"Nuevas mañana" (or "Nuevas el lunes"). Then one cream card (`paper.face`, light theme colors inside) with a row per
quest, **easiest first**; the order never changes when one is completed. A row: an empty circle, the quest's animated
icon on a tile, its title, its bar and "9 / 15" in tabular numbers. **A completed row** has a soft green fill, a green
round check in the circle and a full green bar. Difficulty is not named.

**Quest icons** (the motion pack's, `assets/motion`): the book for sessions and new words; the dumbbell for games and
right answers; the target for words up a state; the flame for study days and streaks; the steps for parts finished.

**Lyra's hero:** the night hero with the Misiones scene, Lyra lying alert on the grass (`alert_resting`; `love`, also
lying on the grass, once all of today's are done) and her speech bubble. The bubble holds one line; how many quests are done is read from
the panel.

The line says how today stands, and only that: it names no quest and quotes no number, never mocks, never sounds sad and
never hurries (§10). The first state that applies, from the top:

| State | Today's quests | For example |
| --- | --- | --- |
| All done | three completed | "Las tres de hoy, hechas. Mañana te espero con otras tres." |
| One left | two completed | "Solo queda una." |
| Under way | any progress | "Buen ritmo. Vamos a por las siguientes." |
| Not started | no progress | "Tres misiones para hoy. ¿Empezamos?" |

Each state has at least three lines. The local date picks one, so it holds all day and changes from day to day.

States: loading as other tabs load; if the data cannot be read, one line saying so (studying is not affected); offline
it works fully, since everything is on the phone. Rows are not tappable; the tabs are the only controls.

**Logros (the third tab)** (redesigned by Lars, 13 December 2026, from his reference video; built, phone checks pending): five families
of medals, one badge each. The catalog, the targets and what each counts are in `docs/ARCHITECTURE.md` (Misiones).

- **Hero:** Lyra's, as on the other tabs (the three tabs act alike). On Logros she lies with her heart (`love`) and
  says "Mira todo lo que llevas.".
- **The panel:** one framed box with the gold trophy and its laurels, under it "3 de 19 desbloqueados" (the number earned
  in gold), then "Mi colección" and a grid of 3 columns (2 at a large font size): Sesiones, Racha, Palabras, Aciertos,
  Zonas, in that order, which never changes.
- **A badge** shows the art of the **highest level earned** (bronze, silver, gold, diamond; Zonas stops at gold), or the
  family's locked art when none is; under it the family's name and the progress to the **next** level, "34 / 100" in
  tabular numbers. A family with every level earned shows its top art and "500 / 500". Zonas counts parts of the zone
  being worked on ("12 / 20" of zone 1, then of zone 2), the lowest one not yet earned.
- Badges are not tappable.

**Art** (`assets/achievements/`): a still PNG for each of the 19 levels and 5 locked medals and the trophy, and
shared looping WebP overlays (`shine-0` to `shine-2` for earned medals, one per column so they do not blink together,
`shine-locked`, `trophy-motion`) drawn over the still.

**Motion** (all on the UI thread, no sound or haptic: the results already celebrated; none ambient except on Logros):

- **Entrance:** the first time a tab of the panel is shown after the app starts, each of its blocks rises 12dp
  and fades in, 60 ms apart (`durationBase`, `easeEnter`). Not on later visits: a swipe shows the tab while it moves, and
  content already seen must not vanish to arrive again. Semanales counts as seen only once it has been shown.
- **Bars** fill from what the learner last saw to where they are now (`springSettle`), starting when the tab is the one
  shown. A quest never seen starts empty. If what was seen is more than what there is now, the bar is simply shown.
  Numbers show their final value at once.
- **The seal:** a quest completed since the last visit gets its seal with `springPop` and one gold ring that spreads and
  fades, once, after its bar has filled.
- **Ambient, Logros only:** the overlays loop on the trophy and the badges. They are ambient animation (§6):
  never below 45 fps on the A22, and they play only while the Logros tab is the one shown. If they miss that, the locked
  medals' overlay goes first, then the earned medals'.
- **Reduce motion:** everything is shown in its final state with a `durationFast` fade (§6), and the overlays are not drawn.

What was last seen is kept on the phone only (`docs/ARCHITECTURE.md`, Misiones).

**On the session results (since 2 December 2026):** what a session completed has its own screen, the missions screen (§14,
Session results). **Contrarreloj's results** show what a run completed in a panel of their own (§14 Contrarreloj, Results).

**Accessibility and text:** a row reads as one sentence ("Acierta 15 palabras, 9 de 15", "…, cumplida"), and a tab says
whether it is selected. Lyra's line is read from her bubble. A medal reads as one sentence ("Racha, medalla de plata, 34 de
100 para la de oro"; "Zonas, sin medalla, 12 de 20"), and the trophy is decorative.
Progress never rests on a bar or a color alone (numbers, dates and the check carry
it). Titles wrap freely at large font scales. Titles and Lyra's lines
are checked with long text and in every interface language.

**Later, with rewards** (Lars's idea, 30 November 2026; not built): when completed quests have rewards to claim, the
Misiones tab shows how many are waiting (1, 2, 3) as a count at the top right of its icon. It waits for rewards to be
designed, since the first version has nothing to claim; its look, what claiming is and what a screen reader hears are
decided then.

**Open, to decide:** whether the Misiones tab shows a dot after a completion, whether Home shows today's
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
- Inicio (§14): check on the A22 the path's long scroll, the dock of tiles with large text and with the placement offer
  showing, and what Lyra says there (`design/REDESIGN-2026-12.md`).
  **Swipe between tabs** (§13, decided 30 November 2026): kept as long as tab screens have no sideways gesture of their
  own; if one is ever needed, weigh it against the swipe then. Check on the A22 that the screen a swipe brings in, which
  loads once chosen, does not flash.
- Night screens (§2): measure the star field and the constellation together on the A22 in a release-like build; if they
  hold, consider letting a quarter of the field twinkle (it would then be the screen's ambient animation, sharing the
  pulse's clock and watchdog). Check the night-to-paper transition in light mode on the phone.
- Misiones redesign (§14, decided 3 December 2026): once built, check on the A22 the entrance and the bars while swiping
  into the tab (60 fps in a release-like build), the three tabs at 360dp with long titles, and the largest font.
  Lyra's lines need the same copy review as all copy.
- Mascot art (Lars, brief in §10): not needed for 1.0.0; the placeholder ships until it is ready.
- App icon (§5): check it on the A22 launcher, themed icons included, in an installed build.
- Native splash (§14, Start-up): check it in a release build on the A22 (its color, the status bar over it, the
  change to the first screen). `eas.json`'s `preview` profile builds that APK (arm64 only).
- Duotone icon set: made later. Until then, the few icons the components need (check, close, speaker) are simple paths
  drawn for Lyra in `src/ui/icon.tsx` (`assets/icons/LICENSE.md`).
- Asking a signed-in learner to accept: those signed in before the checkbox, and everyone when the terms change. Needed
  before the server requires an acceptance to upload answers (`docs/ARCHITECTURE.md`, Terms acceptance).

### Mis mazos (test builds only)

Perfil has a "Mis mazos" row above the account, only in development and preview builds. Every screen of it is a
Perfil-style night page.

- **Closed:** signed out, a centred title and paragraph with the primary button that opens Cuenta. Without Premium, the
  same message and, under it, one danger button per deck: deleting never needs Premium.
- **Open:** the decks as rows (name, card count), "Crear mazo" as the primary button and "Papelera" as a ghost one. A deck
  shows its cards as rows (word, translations), then "Agregar tarjeta" (primary) and "Editar mazo" (secondary).
- **Studying:** above a deck's cards, a muted line says what there is today ("3 para repasar · 5 nuevas") with "Estudiar"
  as the primary button ("Agregar tarjeta" is then secondary). With fewer than 4 cards the line asks for the missing ones,
  and with nothing left today it says so; neither shows the button. The session itself is the same screen as Aprender.
- **Forms** are labelled fields down the page, errors under their field on save. A deck's two languages are chosen once,
  each in a field that opens a pop-up with the languages and their flags (the chosen one carries the language menu's
  check), and are not offered again when editing.
- **Pictures:** a card's form offers "Agregar imagen" under its fields, then the picture with "Cambiar imagen" and
  "Quitar imagen". When studying, the picture sits above the word on the card a new word opens with, whole and never
  cropped, 180 dp tall. A picture that has not reached this phone yet takes no room.
- **Deleting is asked twice** in place: the danger button turns into "Sí, mandar a la papelera". The trash lists what was
  deleted in the last 30 days; tapping a row restores it.
