# Lyra

A mobile app that teaches vocabulary through short games, with spaced repetition (FSRS) deciding what to review and when.
**The first version teaches English to Spanish speakers, but Lyra is built to grow into more target languages for more
kinds of speakers.** Nothing in the code, data or content may assume that pair (see "Languages" below).
Android first, tested on Lars's Samsung Galaxy A22 5G. iOS and web come after the MVP.
Audience: 16–35 (beginners to lower-intermediate), with a mature tone; minimum age 13, never designed for or aimed at children.
Priorities, in order: **learning that works (correct scheduling, nothing lost), smooth on a mid-range Android phone,
study works fully offline, a UI that is playful, polished and finished.**

Read before building: `docs/ARCHITECTURE.md` (the decided architecture and why), `design/DESIGN.md` (the design system;
its 🔒 rules are as binding as the ones here) and
`design/SHIPPING.md` (the checklist a change must pass).

## Stack

Exact versions live in `package.json`; these are the ones that matter when reading docs.

- Expo SDK 58, React Native 0.88 (New Architecture always on), React 19.3, TypeScript 6 (strict), Expo Router (typed routes)
- Reanimated 4 + react-native-worklets, Gesture Handler 3: game animation and drag-and-drop
- Planned, each added only when its phase starts (and only after Lars approves it, see Dependencies):
  expo-sqlite (everything persistent), ts-fsrs (behind our scheduler wrapper), Zustand (live session state only),
  Supabase (Auth, Postgres with RLS, Storage; events upload straight through the API under RLS, an Edge Function only when the server must compute from events)
- Installed: expo-haptics (answer and session haptics, `src/ui/feedback.ts`, which also plays the interface sounds with expo-audio; approved by Lars on 24 November 2026), i18next + react-i18next + expo-localization (interface text, `src/i18n`), `intl-pluralrules` (Hermes has no
  `Intl.PluralRules`; imported only in `src/i18n/create-i18n.ts`), `@shopify/react-native-skia` (all custom drawing:
  constellation, icons, mascot animation; replaces react-native-svg and Lottie, `design/DESIGN.md` §12),
  react-native-pager-view + react-native-tab-view (swipe between tabs, through Expo Router's swipeable tabs; approved by
  Lars on 30 November 2026),
  expo-notifications (local daily reminder only, no push; approved by Lars on 27 November 2026, `src/features/reminders`),
  react-native-keyboard-controller (study sessions follow the keyboard frame by frame; approved by Lars on
  30 November 2026),
  expo-video (the looping background scenes, `src/ui/ambient-video.tsx`; approved by Lars on 13 December 2026),
  expo-secure-store (the signed-in session, `src/data/session-storage.ts`; approved by Lars on 16 December 2026),
  expo-audio + expo-asset (playback of the clips in word packs; expo-asset is expo-audio's required peer dependency, `src/features/audio`),
  expo-image-picker (choosing a profile photo from the library through the system picker; no camera, no permission;
  approved by Lars on 2 December 2026, `src/features/profile`)
- Tests: Jest 30 with `jest-expo`. Lint: ESLint 9 with `eslint-config-expo` plus Lyra's rules in `eslint.config.js`
- Node 22.13 or newer (`.node-version` pins 24 for CI). npm is the package manager (`package-lock.json`).

## Commands

- `npm run check`: typecheck, lint and tests, in that order. **Must pass before every commit.**
- `npm run typecheck` / `npm run lint` / `npm test` (`npm run test:watch` while working)
- `npx expo start`: dev server. On the phone: Expo Go while every native module is in Expo Go; a development build
  (`npx eas-cli@latest build --profile development --platform android`) as soon as one is not.
- `npx expo install <pkg>`: the only way to add a package (after approval). Never `npm install <pkg>`.
- `npx expo install --check` and `npx expo-doctor`: run before and after any SDK or native library upgrade.

GitHub runs typecheck, lint, tests and expo-doctor on every pull request (`.github/workflows/ci.yml`). Never merge while a
check is red. GitHub cannot enforce that on this plan for a private repo, so it is on us.

## Project structure

```
src/
├── app/            # Expo Router: route files only. Each renders a screen from features/. No logic here.
├── core/           # Pure TypeScript: learning engine, rating policy, scheduler wrapper, replay, shared types. Unit-tested.
├── data/           # Everything that touches storage or the network: SQLite schema, migrations, repositories, sync, Supabase client
├── features/       # games/ (registry, session runner, one folder per game), vocabulary/, progression/, auth/ ...
├── ui/             # theme tokens (theme.ts) and shared components
├── state/          # Zustand stores, live session state only
└── i18n/           # translation files (es first) and the i18n setup
content/            # source word lists, licenses, and the scripts that build word packs
supabase/           # migrations/ and functions/ (when phase 6 starts)
tooling/            # tests for the project's own rules (eslint-rules.test.ts proves the lint rules fire)
docs/ design/       # architecture, design spec, shipping checklist
```

Create a folder when the first file needs it, not before. No `utils/`, `helpers/`, `lib/`, `hooks/` or `constants/`
dumping grounds: code lives with the feature that owns it, or in `ui/` or `core/` when shared.

## Rules that must not be broken

### Learning and data
- **Review events are append-only.** Every answer is stored as an immutable `review_events` row and is never updated or
  deleted by the app. The one exception is erasing the phone at the learner's request (`erasePhoneProgress` in
  `src/data/erase-progress.ts`): deleting their account and choosing to erase this phone too, signing out (only after
  everything was uploaded, or after they confirm losing what was not), or starting their account on a phone that holds
  another account's progress (decided by Lars, 16 December 2026). Card state (FSRS), XP, accuracy, the daily goal and every stat are derived from events. If a derived value
  is cached for speed, it can always be rebuilt from events and is never the source of truth.
- The **streak** counts days with a finished session. Events cannot say a session finished, so each one is recorded in
  the append-only `study_sessions` table (same rules and same one exception as `review_events`), and the streak is
  derived from those rows, never stored (`docs/ARCHITECTURE.md`, Streak and daily goal; decided by Lars, 27 November 2026).
- A **placement test** answer is a review event like any other but with **no rating**: it schedules nothing, replay skips
  it, and it never lights a star or counts in accuracy. Where teaching starts is stored in the append-only `placements`
  table (`docs/ARCHITECTURE.md`, Placement test).
- **Repaso** (practice whenever the learner likes) never teaches a new word. An answer about a word Aprender would ask
  today is rated as in Aprender; any other is stored with **no rating**, like a placement answer, so practice is never a
  shortcut to the path or to Familiar (`docs/ARCHITECTURE.md`, Repaso; decided by Lars, 28 November 2026).
- **The path** (`src/core/path`) decides what is taught as new, and it is the same for every learner: each part is cut
  into **steps** of at most 6 new words, steps run in teaching order inside three difficulty **zones**, and a review
  node follows every second part. Nothing locks: a part opens by being reached, and finishing steps only moves the
  learner on. What FSRS decides is what fills a step (the reviews due), never which words a step teaches. Where the
  learner is on the path is derived from rated answers and `placement` unlocks, never stored, so it works on every
  device (`docs/ARCHITECTURE.md`, The path; decided by Lars, 10 December 2026). The one choice is the **crossroads**
  after a completed part, among parts of the same zone; the choice is never stored either, the chosen part's answers
  record it (decided by Lars, 12 December 2026).
- **A new word is asked in three rounds** (recognise, in context or by ear, produce). Rounds 1 and 2 are stored with **no
  rating**; round 3 carries the only rating, decided knowing how the earlier rounds went (never Easy on a word's first
  day), so each word gets **one FSRS review per step**, not three at zero elapsed time. Only `rateResult` in
  `src/core/learning` makes that decision.
- **Stars are a medal, not a gate.** A part's 1 to 3 stars come from the current state of its words (learned, Familiar,
  Dominada) and can drop; they never block a step. Nothing in the app is bought or spent: there is no key, free pick or
  other currency that opens content.
- **Contrarreloj** (the one timed mode, chosen by the learner) never rates: every answer is stored with **no rating** and
  its run's `run_id`. Aprender and Repaso never show a clock. Its formats are not in the game registry, scores and records
  are derived from events and finished runs (rows of `study_sessions`), and any score others see is computed on the server
  (`docs/ARCHITECTURE.md`, Contrarreloj; decided by Lars, 29 November 2026).
- **Mis mazos** (the learner's own decks, Premium, test builds only, never in 1.0.0) is a separate mode: a deck never
  enters the path, stars, placement, Repaso or Contrarreloj. A card has a pack word's shape, a deck declares its two
  languages, and its answers go to the append-only `deck_review_events` (same rules and same one exception as
  `review_events`). Premium is enforced by the server; when it ends the decks lock but nothing is deleted
  (`docs/ARCHITECTURE.md`, Mis mazos; decided by Lars, 17 December 2026).
- Every game returns the same `GameResult` shape (word, exercise type, correct, hints used, response time). Only the rating
  policy in `src/core/learning` turns a result into an FSRS rating. A new game never touches `src/core`.
- Every event stores its exercise type. FSRS parameters are never tuned per game.
- Games are registered in `src/features/games/registry.ts`, in order of preference; each declares its exercise type, recall kind, the
  items it serves (new, review, check, retry) and the words it can show. A board reports answers without its exercise type or
  recall kind; the registry adds them. Games so far: Word Match, Elige el significado and Completa la frase
  (recognition; decided by Lars, 24 November 2026), Escribe la palabra (production; 26 November 2026),
  Escucha y elige (recognition by ear; 26 November 2026), Escucha y escribe (production by ear; 2 December 2026) and
  Elige la palabra (recognition from a definition in the learner's language; 3 December 2026) and
  Ordena la frase (recognition, building the example sentence from tiles; 6 December 2026).
  The quick check of a placed learner is Elige el significado under its own exercise type (`quick-check`;
  27 November 2026).
- Scheduler fuzz is off or seeded, so replaying the same events on any device produces identical card state.
  A test proves it (replay determinism) and must stay green.
- Any change to the rating policy or the scheduler wrapper comes with a unit test for the new behavior.
- ts-fsrs is only imported inside the scheduler wrapper in `src/core/learning`. Nothing else knows it exists.

### Ids, dates and deletes
- Every stored row that can sync has a single `id`, a UUIDv7 generated on the device. Never an autoincrement id.
- "Today", streaks and daily goals use the learner's **local calendar date** as `YYYY-MM-DD`, never a UTC timestamp. Only
  columns named `*_at` are timestamps (UTC, ISO 8601).
- No hard deletes from the app. Mark rows with `deleted_at`; queries filter `deleted_at IS NULL`. Only the server removes
  data for good.

### Code boundaries (ESLint enforces these)
- `src/core` imports nothing from React, React Native, Expo, Supabase, Zustand or other app folders. It must run in plain Node.
- `src/app` holds route files only. Screens, components and logic live in `src/features` and `src/ui`.
- Zustand holds only live session state (current exercise, combo, timer). Persistent data is read from SQLite; never keep
  two copies of the same data.
- Every visible string goes through i18n; no text written inside JSX. Spanish (`es`) is the first interface locale, and more
  will follow. Use `const { t } = useTranslation()` and `t('feature.key')`; keys are type-checked from the Spanish files, so a
  typo fails typecheck. Translation files are `src/i18n/locales/<code>/common.json`, bundled in the app (they work offline).
  The list of shipped interface languages and the fallback live only in `src/i18n/resources.ts`. Every language must have
  exactly the same keys and `{{placeholders}}` (`src/i18n/i18n.test.ts` checks this). Plurals use `_one` / `_other` suffixes
  (add `_few`, `_many` etc. for languages that need them), never string concatenation. Dates and numbers use `Intl`.
- Interface text is only UI strings. Words, translations and examples inside word packs are content (see Languages).
- No literal colors outside `src/ui/theme`. Sizes, spacing, radii and durations come from theme tokens.
- Never silence a lint rule with `eslint-disable`, `@ts-ignore` or `@ts-expect-error`. Fix the code, or change the rule in
  `eslint.config.js` in a pull request with the reason written next to it.
- No `any` in new code. Validate data that crosses a boundary (network, storage, word packs) before trusting its type.

### Expo and native
- Expo changes every SDK. Before writing code that uses an Expo, EAS, React Native, Reanimated or Gesture Handler API, read
  the docs for the installed version: `https://docs.expo.dev/versions/v58.0.0/`, `https://docs.expo.dev/llms.txt`, or the
  Expo MCP tools. Never write these APIs from memory. Commonly confused: Reanimated 3 vs 4 (worklets moved to
  `react-native-worklets`), `expo-av` (removed) vs `expo-audio` / `expo-video`, `react-test-renderer` (deprecated) vs
  `@testing-library/react-native`.
- `ios/` and `android/` are generated (Continuous Native Generation) and gitignored. Never create or edit them. Native
  behavior is configured in `app.json` and config plugins.
- Upgrade the SDK or native libraries only between features, on their own branch, with `npx expo install --fix` and
  `npx expo-doctor` clean before and after.

### Dependencies
- **Ask Lars before adding any dependency.** Say what it is for, why something already installed cannot do it, its size,
  whether it has native code (and so needs a development build), and how maintained it is. Prefer Expo modules.
- Install only with `npx expo install`. Never pin a native library's version by hand.

### Server and security (from phase 6)
- Every migration that creates a table also enables Row Level Security and adds its policies, in the same file.
- New migration files only; never edit one that has been applied. Additive changes first, removals in a later release.
- League scores, XP for competition and anything other people see are computed on the server from synced events, never
  sent by the app as numbers.
- Event upload is idempotent: the server ignores an event id it already has.
- Never put secrets in the repo or the app. `EXPO_PUBLIC_*` variables end up inside the app bundle, so only the public
  Supabase URL and anon key may use them, in `.env.local` (gitignored). Never the `service_role` key, a database password or
  a signing key. Never paste them into a chat either.

### Privacy and legal pages
- What the app collects, stores or sends, and who receives it, is written in `legal/pages/privacy.html`. A change to any of
  these (a new field on an event, an analytics or crash tool, a new provider, a new permission such as the microphone or
  location) updates the privacy policy in the same pull request, and `legal/legal.json` holds the contact address, the
  responsible person and the dates. Never add a tracking, advertising or analytics tool without Lars's approval, which is a
  dependency decision and a privacy one.

### Languages
- Three languages are always separate things: the **target language** (what is taught), the **learner's language** (what
  translations and explanations are written in) and the **interface language** (the app's UI text). Today they are English,
  Spanish and Spanish; none of them is ever assumed.
- Languages are data: BCP 47 codes (`en`, `es`, `es-MX`) stored on packs, words and events. Never write `'en'`, `'es'`,
  "English" or "Spanish" into logic, branching, folder names or type names. A feature that only works for one pair is a bug.
- A word pack is identified by its target language and the learner's language it is translated into. Adding a new pair means
  adding content and translation files, not changing code. Anything that is genuinely language-specific (for example
  German articles) is a game or content option selected by data, never a special case in `src/core`.
- Difficulty belongs to a pair of languages, not to a word: a cognate with the learner's language is easier, so the same
  word list is ordered per learner's language. Topics are language-agnostic, so adding a pair is mostly a data task.
- Right-to-left scripts, plural rules and text that grows when translated must not break a layout. New screens are
  checked with long text.

### Content
- Every word pack records the source and license of each word list, recording, image and translation in its metadata.
  Nothing with an unknown license ships.
- Packs are versioned. A new version never breaks events already recorded against the old one (word ids are stable).
- **Licenses (the app may be sold, so nothing non-commercial ships):** never use CC BY-NC, or any license that forbids
  commercial use, for anything in a pack or the app. Every dataset's source, license and required attribution is recorded in
  `content/LICENSES.md`, and the attributions are kept so the in-app credits screen can show them.
- **Anki decks are never a content source.** A deck may at most be read for its bare headwords (the words themselves),
  and only when we record which deck and under what terms. Never copy or ship anything else from a deck: translations,
  examples, audio, images, mnemonics, tags, ordering or groupings. The final selection, topics, grouping and ordering are
  always our own. Today no deck is used: the first pack's headwords come from NGSL, and a deck whose selection comes from a
  commercial book (for example "3k Palabras Esenciales en Inglés", a clone of Compass Publishing's 4000 Essential English
  Words) is not used at all.
- Preferred open sources: for headwords, an open frequency list (NGSL); for meanings, Wiktionary-derived data (CC BY-SA);
  for example sentences, Tatoeba's **CC0** export first, and its CC BY 2.0 FR sentences only when no good CC0 one exists
  (each author is then recorded and shown in the credits); JMdict and CC-CEDICT where the language needs them. Audio and
  images are generated by us or come from sources with a license we can record.
- **Word groups:** vocabulary is grouped by topic and ordered by difficulty (`docs/ARCHITECTURE.md`, Word groups and the
  path; `design/DESIGN.md` §9). Each word has exactly one primary topic; the topics are language-agnostic data, never code.
  A group is one topic cut into parts, and the path walks the parts of every group in teaching order (27 November and
  10 December 2026). A published part is never re-cut: a word added later joins a new one at the end of its topic and
  never moves words between published ones, so step ids stay stable.
- Users may one day import their own `.apkg` decks (they bring the content, we never redistribute it). Do not design it out.

### Performance and accessibility
- The Galaxy A22 5G is the reference device. Anything the learner touches (game interactions, answer feedback, drag,
  scrolling, screen transitions) holds 60 fps on it, and anything that misses that does not ship. Ambient and celebration
  animation may dip but never below 45 fps, and stops itself if it would (budget in `design/DESIGN.md` §6).
- Animations run on the UI thread (Reanimated shared values and worklets). Never update React state every frame.
- Long lists are virtualized. Keep few animated views on screen at once.
- Touch targets are at least 48dp. Text respects the system font size. Icon-only controls have an accessibility label.
  Motion respects the system's reduce-motion setting.

## Shipping bar

A pull request merges only when it meets `design/SHIPPING.md`, not only when it works. "It works, we'll design it later"
never ships, even for one button. Every pull request shows screenshots or a screen recording from the phone of every changed
screen, says how to try it, and lists plainly what was not verified (`.github/pull_request_template.md` asks for these).

## Working agreements

- Work in small milestones. After each one: `npm run check` green, a clear commit, and a two-line summary of what changed
  and what Lars should check by hand on the phone.
- Say plainly what is not verified. Never claim something works on the phone without having seen it run there (or Lars
  confirming it).
- When something needs an account, a secret or a decision only Lars has (Expo, EAS, Google Play, Supabase), stop and say
  exactly what Lars must do and what to paste back. Never guess values.
- If a doc, API or version detail might have changed, check the current official docs.
- Everything in the repo (code, comments, commits, docs, pull requests) is in English. Only the app's UI text is Spanish.
- Address Lars by name. Direct, concise answers.

## Git workflow

- **Never commit to `main`.** Work on a branch named `lars/<topic>` (`lars/word-match-game`), started from an up-to-date
  `main` (`git pull --rebase origin main`).
- One milestone per pull request; keep them small. Open the pull request with the template filled in.
- **Before opening every pull request, run `/thermo-nuclear-code-quality-review:thermo-nuclear-code-quality-review`** on the
  branch, after its last commit. Fix what it finds, or answer each finding in the pull request description with a reason.
  The pull request is not opened until this has been done.
- Lars merges (squash) once CI is green, the shipping bar is met and the change was tried on the phone. Delete the branch
  after merging.
- Commit messages: imperative, short subject ("Add rating policy"), a body when the why is not obvious.

## Graphify

Graphify indexes `larsorbegozo/lyra` from `main`. Use it for code structure; use grep for literal strings and for docs, content and config.
- Before changing `src/core/learning` (rating policy, scheduler wrapper): run `graphify_impact` and `graphify_tests_for`.
- Before adding or changing a game, or a repository/schema function: run `graphify_callers` and `graphify_impact`.
- Before opening a PR: run `graphify_impact` with `include_risk=true` on the changed symbols.
- Trust a result only if its `commitSha` equals `git rev-parse HEAD`. Otherwise read the current files.

## Open decisions

Recorded here so nobody assumes them. Remove a line once it is decided and written into the rules above.

- Regional Spanish: plain `es` for everyone for now; add `es-MX`, `es-AR` etc. overrides only when real wording differs.
- Business model: subscriptions are not decided (`docs/ARCHITECTURE.md`, "Not now"); Premium exists only as an
  entitlement Lars sets by hand for testers (Mis mazos). The no-NC license rule holds either
  way, so a later paid tier never forces a content rewrite.
- Google Play: personal account created after November 13, 2023, so production needs a closed test with 12 testers opted in
  for 14 continuous days. Decided by Lars (24 November 2026): the account and the tester checklist wait until the app is close
  to 1.0.0; plan for the 14 days when scheduling the release.
