# Lyra architecture

Decided from the architecture review of 23 November 2026, adapted to what Lyra is: a vocabulary app that starts by teaching
English to Spanish speakers and is designed to add more target languages and more kinds of speakers later. Android first.
`CLAUDE.md` holds the rules; this file explains the shape behind them and the order we build in.

## Languages

Three things are kept apart everywhere: the **target language** (taught), the **learner's language** (translations and
explanations) and the **interface language** (UI text). The first release is `en` / `es` / `es`. They are BCP 47 codes
stored as data on packs, words and events, so a new language pair is new content and translation files, not new code.
A word pack is identified by (target language, learner's language, version). Games must work from pack data; anything
specific to one language (for example German articles) is an option the pack or game declares, never a branch in `src/core`.

## The idea in one paragraph

The phone owns the study loop; Supabase owns accounts, content and (later) competition. Study works fully offline. Every
answer is stored as an immutable review event, and each card's state is derived by replaying its events through FSRS. Games
only report a result; the engine turns it into a rating and a next review date. New events upload once; word packs download
as versioned files from Supabase Storage.

## Layers

| Layer | Where | Knows about |
| --- | --- | --- |
| Routes | `src/app` | Which screen renders at which URL. Nothing else. |
| Features | `src/features` | Screens, games, the session runner. Read data through `src/data`, compute through `src/core`. |
| UI kit | `src/ui` | Theme tokens and shared components. No data access. |
| Live state | `src/state` | Zustand stores for the session in progress. |
| Data | `src/data` | SQLite schema, migrations, repositories (plain SQL), sync outbox, Supabase client. |
| Core | `src/core` | Pure TypeScript: types, rating policy, scheduler wrapper, replay. No React, no Expo, no I/O. |

`src/core` is kept free of React Native so it can be unit-tested in Node and, later, shared with a web app or server.

## Learning engine (`src/core/learning`)

- **Game result** (same shape for every game): word id, exercise type, correct, hints used, response time.
- **Rating policy** (initial; tune with data, never per game): wrong → Again; correct with a hint → Hard; correct → Good;
  only unaided recall (for example typing a word heard in audio) can earn Easy. Recognition exercises such as matching are
  capped at Good. A placement test answer gets no rating at all (Placement test, below), nor does a Repaso answer about
  a word Aprender would not ask today (Repaso, below).
- **Scheduler wrapper**: the only place that imports ts-fsrs. Fuzz off or seeded, so replays are deterministic. Keeping
  the raw events means schedules can be recomputed with any future algorithm.
- **Replay**: rebuilds every card's state from its ordered events. Used on a new device and to verify sync.
- **Answer** (`answer` in `src/core/learning`): turns one `GameResult` into its review event and the card's next state,
  advancing the card exactly as replay would, so the cached `cards` row always equals a replay of the word's events
  (a test checks this after a whole session).

## Word groups and the path (groups decided by Lars, 27 November 2026; the path replaced keys, 10 December 2026; built except where marked)

This replaces numbered levels, and then the keys that first opened the parts. Keys, free picks and the spend-a-key list
were taken out of the app on 10 and 11 December 2026 (PRs #214 to #219): learners found "a part opens with a key, a placed
learner starts with many open, free picks are a second currency" too much to learn. One sentence replaces it: **finish a
step and the path moves on; the parts you know well earn stars.** The reasoning and the decisions (D1 to D10) are in
`docs/path-without-keys.md`. What the learner sees is in `design/DESIGN.md` §9 ("Groups and the path").

**Groups.** A topic is one group and one constellation ("Colores", never "Colores 2"). Each word is in exactly one
group.

**Parts.** A group's words are ordered easiest first (the same difficulty as today) and cut into up to 4 parts of about
25%, each of at least 10 words: `parts = max(1, min(4, floor(words / 10)))`, split as evenly as possible. A group of 11
words has one part; one of 80 has four parts of 20. The cut is content, stored in the pack. **A published part is never
re-cut:** words added later join a new part at the end of their group, which the size and count limits above do not
apply to. That is also what keeps step ids stable.

**In the pack.** Each group may also name a `color` and an `icon` (keys the app knows, for its Palabras tile; per topic in
`content/topics.json`, stored by SQLite migration 21). `npm run build:parts` cuts `topics.txt` into `parts.txt`, which is then reviewed by hand and read by
`npm run build:pack`. The pack lists its `groups`, each with its `parts` (a part id is `<topic>.<number>`).
`parsePack` requires every word in exactly one part. The size rules are not checked there, so that later words can have a
part of their own. Installing a pack stores `word_groups`, `word_parts` and each word's `part_id` (SQLite migration 15).

### The path (`src/core/path`)

**The path is fixed; the review is not.** Every learner walks the same path. Everything below is computed from the pack
and from the answers, and nothing about the path is stored.

- **Teaching order.** Parts follow `partsInTeachingOrder`: every group's first part, then every group's second, and so
  on, so topics are interleaved by default. The learner's choices bend it inside each zone: parts already begun come first,
  in the order they were begun (the earliest first rated answer), so the order needs nothing stored.
- **Steps.** A part is cut into `ceil(words / NEW_PER_STEP)` steps (`NEW_PER_STEP` = 6), in the pack's word order and as
  evenly as possible (11 words = 6 and 5, never a step of one). A step always teaches the same new words to everyone.
  A step id is `<part id>#<index>`. About 119 steps for the first pack's 48 parts.
- **Review nodes.** After every second part (`REVIEW_EVERY_PARTS` = 2) the path holds a review node (`review#<last part
  id>`). It teaches nothing new and **blocks the next step until it is done** (decided by Lars, 11 December 2026; built in
  #222). It is **done** once a session has begun after the first rated answer of the last word its parts taught
  (`doneNodeIds`: the session that taught them began earlier, so it never counts; a session of any kind counts, but only
  a finished one is stored), or when all its parts were placed, since there is nothing to review. It is derived from
  `review_events` and `study_sessions`, so it needs no table, migration or sync, and a learner who studied before the
  path existed has their old nodes done at once. **Its session** is a Repaso of the words its parts taught
  (`reviewWordIds`, planned by `planRepaso` from `planNextSession`): words waiting today first and rated as in Aprender,
  then the weak ones, the rest unrated. The reviews due of other parts are not mixed in; they return in the sessions of
  the steps after it. A part without words never holds the path.
- **Zones.** The path is cut into `ZONE_COUNT` = 3 zones by difficulty: the first parts of every group, the second parts,
  and everything after. A zone is a contiguous slice of the teaching order, so it needs no new data in the pack. A zone
  opens when every part of the one before is completed (D10); the screen shows the opened zones and, past the last one,
  only a foggy glimpse of the next (`openZoneCount`).
- **Where the learner is.** A step is **done** when every word of it has a rated answer, or its part was placed by the
  placement test (`doneNodeIds`). This is read from events and `placement` unlocks, so it needs no column and no sync,
  works on every device, and counts what a learner studied before the path existed. It does not wait for a word to reach
  some memory level, so progress is predictable and never stuck on "faltan 2". `pathState` returns the next node (the
  first not done), the completed parts (all their steps done) and the open zone count.
  The cost, accepted: a learner who answered every word of a step in a session they then abandoned has that step done.
- **Completed and mastered are different things.** *Completed* moves you forward: all the part's steps are done.
  *Mastered* blocks nothing: `masteryStars` gives 0 to 3 stars, one for each level (learned on two different local dates,
  Familiar or better, Dominada) that 80% of the part's words have reached, in order. Stars follow the words' current
  state and drop when words are forgotten (D2), until reviews bring them back.
- **Placement test.** Parts before the start part are `placement` unlocks: their words are checked (quick-check) as before
  and their steps are skipped ("Ya lo sabías"). They earn nothing. A learner who skips the test starts at the first part
  in teaching order.
- **Reviews are never locked.** The path only decides which words are taught as new. A word with a card is always reviewed
  when due, and Repaso works as before.
- New words of one step come from a single part, so a session teaches one step.

### A step: three rounds and one rating

A new word is asked three times in its session, harder each time (decided D8; built in #210): **round 1 recognise** (Word
Match, Elige el significado), **round 2 in context or by ear** (Completa la frase, Ordena la frase, Escucha y elige),
**round 3 produce** (Escribe la palabra, Escucha y escribe). The rounds of a word stay in order; reviews due are mixed
between them. 6 words x 3 rounds is 18 exercises, so a session is near its normal size even with no reviews. No clock:
the difficulty comes from the exercise type.

**One FSRS rating per word per step.** Every round is stored as an event with its exercise type, but the rating policy
turns them into a single rating: rounds 1 and 2 are stored with `rating` null (like a Repaso practice answer), and round
3 carries the rating, decided knowing how the earlier rounds went (`rateResult` with `EarlierRounds`): Again if round 3 is
wrong; Hard if an earlier round was wrong or a hint was used; Good if clean; never Easy on a word's first day. Three
rated answers on one day would have been three FSRS reviews at zero elapsed time, which is not what the scheduler models.
Replay stays event by event and deterministic, since the unrated path already existed; the daily goal and accuracy count
every round of a word taught that day (`studyEvents`). FSRS parameters are not tuned for this.

**The rest of the session is FSRS.** Besides the step's new words, a session holds the reviews due that day (words of any
earlier part, most overdue first, up to the planner's 60% share) and the words waiting for their second day (below).
Session size (10, 20, 30) changes only the review share, never the step's new words. Reviews ignore topic, so adjectives
return inside a verbs step.

**The second answer comes the next day.** The session planner brings a word first rated on an earlier date (taught or
checked) and not yet learned back from the next local date, even before FSRS says it is due. It is an ordinary rated
review. Learned means right on two different local dates (the dates need not be consecutive and a wrong answer between
erases nothing; only rated answers count), and it is what the first star reads.

### Crossroads

When a part completes the path forks (decided D4 and D5, 12 December 2026; built in #228). `crossroads` returns the
completed part and the ways on: the line's next part first, then up to two other untouched parts of the same zone, the
completed group's next part before other groups (with D10 it is in the same zone only from a group's third part on). There
is no fork while a review node is pending, after a placed part, or once the next part has an answer.

The choice is **not stored**. It goes to the session as `/session?part=<id>`, `buildPath` puts that part next
(`chosenPartId`), and from its first rated answer on the history says the same. A session left before any rating leaves
the fork as it was. The learner cannot leave a half-finished part. On screen, the completed part's sheet (`/part-done`)
opens by itself once per run of the app and again from its stars node.

**Decided, not built.** *Pacing guard (D3):* when the reviews due exceed twice the session size, "Empezar" serves a
review-only session and the step stays where it is, so parts never open faster than FSRS can keep them fresh.

### What is stored

`part_unlocks` is still the append-only table (id UUIDv7, pack id, pack version, part id, source, `unlocked_at`, local
date, device id). It follows the rules of `placements`: never updated or deleted by the app (the one exception is
`erasePhoneProgress`), synced with RLS, and named in `legal/pages/privacy.html`. The app now only writes the `placement`
source. Rows with `starter` and `key` stay as history from before the path and are never written again (D6, recommended:
keep them), so no migration was needed. Unlocks name a part by its row id (`<pack id>/<part id>`). The Supabase migration
`20261127000003_part_unlocks.sql` is applied, so never edit that file; unlocks sync last in each pass.

**Everything else is derived.** Whether a word is learned comes from the `local_date`s of its right, rated events. Done
steps, completed parts and stars come from that and from the cards. Nothing about progress is cached as a source of truth.

**Leftover from keys.** `keyState` lost the key balance, free picks and pickable parts (#221), but the module is still
called `src/core/keys` (with `KeyState`, `loadPackKeys` and `loadKeyState`), and it still holds the open, finished and
placed parts the screens read; renaming it is its own change. `partsFinished` in the quests is kept on purpose: it means
80% of a part's words learned (the first star), which is not the path's "completed" (all its steps done). The path is read
through `loadPackPath` / `loadFirstPackPath` in `src/data/session-candidates.ts`.

**Practising any word whenever the learner likes** is Repaso (below, after Sessions): a word Aprender would not ask
today is answered there without a rating, so it is never a shortcut to the path or to Familiar.

**Placement test and Ajustes** (decided by Lars, 27 November 2026; the free picks went on 11 December 2026):

- Parts the test places earn nothing and their steps are skipped; the path begins at the start part.
- Ajustes **"Nivel"** only offers repeating the test. Choosing a chapter and starting from the beginning go away.
  Because `part_unlocks` is append-only, a repeated test can place more parts and never takes one back.

## Sessions

- **Planning** (`src/core/session`, pure): Aprender takes due reviews first, at most 60% of the session, then the words
  waiting for their second day (The path, above; they may fill the session), then checks of words before the
  learner's start point (Placement test, below) and new words from one group's open parts, in teaching order;
  reviews fill the space when both run out. A wrong first try brings the word back once, three items
  later, as a retry that a game can show in an easier exercise. Only the first attempt at a word in a session is rated.
- **Order** (`mixSession`; Lars, 7 December 2026): the runner shuffles the reviews and the new words of a planned session
  as it begins, each in its block, Repaso's too; checks keep their order. The planning rules above and Repaso's decide which words it holds.
- **Runner** (`src/features/games/session-runner.ts`): plans from `loadSessionCandidates`, and for each first attempt
  saves the event and the card in one transaction (`saveAnswer`) before the session moves on. Retries store nothing.
- **Ids and device**: every event id is a UUIDv7 made on the device; its random bits come from SQLite's `randomblob()`
  (the OS secure source), so no crypto library is needed. The device id is made once and kept in `device_meta`.
  `local_date` is the device's calendar date at the moment of the answer.

## Repaso: practice whenever the learner likes (decided by Lars, 28 November 2026; built 29 November 2026)

What the learner sees is in `design/DESIGN.md` §14 ("Session (Aprender and Repaso)") and §9 ("Inside a group"). Repaso
is the one practice mode, with two ways in: a group's screen ("Repasar este grupo", built first) and Inicio's Repaso tile
(all the pack's taught words). Both plan the same way, over different words.

**It never teaches.** It only asks words the learner has already been taught or checked (a word with at least one rated
answer). New words still come only from the path's next step through Aprender, so the path keeps deciding what is taught.

**How an answer is rated** (it must not be a shortcut to the path or to Familiar):

- A word **Aprender would ask today** (a due review, or a word waiting for its second day; The path, above)
  is rated as in Aprender. It is the same answer the learner would have given there, so it schedules its word, counts
  toward the step's progress, the daily goal and accuracy, exactly as a study answer does.
- **Any other word is answered without a rating**, like a placement answer: it is stored in `review_events` with
  `rating` null, changes no card, does not count as learned (stars), cannot raise a word to Familiar, and is left out of
  accuracy and the daily goal. Replay, the sky, the stats and the goal already read only rated events (`isRated`).
- **No new kind of answer.** An unrated practice answer is exactly what a placement answer already is (an event with no
  rating, no card change), so the two share one path: `AnswerPurpose` is `'study' | 'unrated'` and
  `unratedAnswer` is used by the placement test and by Repaso. Which purpose an item has is
  decided when the session is planned, from the same candidates Aprender reads, and carried on every `SessionItem` as
  its `purpose` (Aprender's are all `'study'`); the runner hands it to the answer in one place, and a board never knows.
  Repaso items keep the kind `review`, so the game registry and the games do not change. A test proves that no run of
  unrated answers changes a card, a learned date or a step.
- **The cost, accepted:** a word that was not due and is missed tells FSRS nothing. Letting such a miss bring the review
  forward is a later decision of its own.
- An unrated Repaso answer is told apart from a placement answer only by its exercise type (the game's own id, never
  `placement-test`); nothing in `src/core` needs to tell them apart. Nothing new is stored or synced, so neither a migration nor the privacy policy changes.

**Planning** (pure, in `src/core/session`, beside `planSession`): from the eligible words of the group (or the pack), at
most 10 items, never the same word twice except as a retry. Words Aprender would ask today come first, the most likely
forgotten first (lowest retrievability, computed in the scheduler wrapper, which stays the only place that reads the
scheduler's numbers). The **weak words** follow, those in Aprendiendo, the same rule Inicio's Repaso tile counts (decided
by Lars, 3 December 2026), and then the rest. Within the weak words and within the rest, the longest unseen come first
(last answer of any kind), then the most likely forgotten, then teaching order: a practice answer moves no card, so
without this every round of the day would ask the same words (found on the simulator, 29 November 2026). Practising a
weak word does not move it out of Aprendiendo: while there are only a few, every round with room asks them all, and
while there are 10 or more, a round with no waiting word asks only weak ones, until Aprender moves them on. A wrong
first try comes back
once as a retry, as in Aprender; retries store nothing. With no eligible word there is no session (the entry shows its
empty state instead).

**Streak.** A finished Repaso writes its `study_sessions` row like any session that stored at least one answer, rated or
not, so it counts for the streak (Lars, 28 November 2026). The daily goal still counts only rated answers.

## Contrarreloj: timed practice (decided by Lars, 29 November 2026; built)

What the learner sees is in `design/DESIGN.md` §14 (Contrarreloj). It is the one timed mode: the learner picks a clock
(60 seconds, or Recarga, which gains and loses time with each answer) and a format (Sí o no, Elige entre 4, Une las
parejas), then answers as many taught words as they can. Later it is the base of league points, gems, friendly matches
(the best score wins) and bosses, so a run must be scored the same way on every device and on the server.

**It never schedules a word.** Every answer is stored as an unrated event (`AnswerPurpose` `'unrated'`, the path the
placement test and Repaso already use): `rating` null, no card change, nothing toward the path, Familiar, accuracy or the
daily goal. A wrong answer given in a hurry must never reset a word the learner knows, and Sí o no can be guessed half
the time, so neither tells FSRS anything true. The rating policy, the scheduler wrapper and replay do not change.

**Unlike a session, every answer is stored**, repeats included: a run asks every taught word once before asking any
again, and the score is the count of right answers, so each one must be an event. Estadísticas' "Esta semana" counts them
(it shows effort); nothing rated does.

**It is not in the game registry.** The session runner must never choose a timed format, so Contrarreloj keeps its own
list of formats in `src/features/contrarreloj`. Each format has its own stable exercise type (`contrarreloj-yes-no`,
`contrarreloj-choose`, `contrarreloj-match`; never renamed once shipped), is a recognition exercise, and reuses the
shared choice and Word Match pieces. Its boards return the same `GameResult` shape as every game.

**A run is a study session, and its score is derived.** Events alone cannot say which run they belong to or whether it
ended, and a league score must be recomputed from synced data. A run that reaches the end of its clock is a finished
session, so it is stored where finished sessions already are, with no second table, sync or restore path:

- **`study_sessions`** gains three nullable columns, set only for a run: `timed_clock` (`fixed-60` or `refill`),
  `timed_format` (the format's exercise type) and `timed_seed`. They join the table's append-only trigger. The row is
  written once, when the results appear, and its `answers` is every answer the run stored (a session's counts first
  tries only). A run that was closed or left early, or stored no answer, writes no row, like a session left halfway.
- **`review_events.run_id`**, a new nullable column: the id of the run an answer belongs to, which is the id its
  `study_sessions` row takes if the run finishes. Null for every other answer. There is no foreign key: answers are stored
  and uploaded before the row exists, and a run left early never gets one. Whoever runs the clock puts it on the event
  it saves; `ReviewEvent` in `src/core/learning` has the optional field and nothing there reads it.
- **Derived, never stored:** a run's score is the number of right events with its `run_id`; the personal record of a
  clock, format and language pair is the best score among its finished runs. A pure function in `src/core/contrarreloj`
  computes both from rows. No record is cached; if one ever is, it is rebuilt from the rows.
- **The clock is not stored, it is replayed.** The seconds left at each moment follow from `started_at`, the clock's
  rules and the answers' `answered_at` and `correct`. **Time changes only when an answer is stored**, so nothing the
  clock did is missing from the events. `src/core/contrarreloj` takes the rules as values (start, cap, gain, loss) and
  never branches on an exercise type: the feature says which values each format uses. A server can later check that no
  answer came after the clock reached 0. Until then nothing validates a run, and nothing depends on it.
- **The seed** plans the run's word order, the side of each Sí o no card and the options, so the same seed over the same
  words gives the same run. Friendly matches will need both players to share a seed and a word set; that is designed
  with them, not now.
- **Syncs with what exists:** one additive server migration adds `run_id` to `review_events` and the three columns to
  `study_sessions`, whose RLS policies already cover them, and the server's trigger already refuses any update. Upload
  and restore carry the new fields. This is new synced data, so `legal/pages/privacy.html` changes in the same pull
  request.

**A run is never paused.** Closing it or leaving the app (Expo's `AppState` going to the background) ends it at that
moment, so a score always means "this much in this clock" and a paused run can never be used to look answers up. The
clock is measured from wall-clock time at each answer, never by counting frames, and drawn on the UI thread.

**Streak and quests.** A finished run is a `study_sessions` row, so it counts for the streak and for the "finished
sessions" quests with no new rule (Lars, 29 November 2026). As with any session, one left halfway does not count. Its
answers are unrated, so they count for nothing else in Misiones; the "every game" metrics are about the registry's games,
and Contrarreloj's formats are not among them.

**Which words.** The taught words of the current pack (at least one rated answer), all groups, as Repaso's pack-wide way
in. With fewer than 10 the mode is locked (its entry says how many it needs). Distractors follow the choice games'
rules, from the whole pack.

**In the code.**

- `src/core/contrarreloj` (pure, unit-tested, built): the clock replay, run scores and records from rows, and the
  seeded planner of the word order and Sí o no cards, on the repeatable randomness of `src/core/random` (also used by the
  constellations and quests). Tests prove the same seed gives the same run, the Recarga clock
  ends where its replay says, and a record is the best score of its clock, format and pair.
- `src/data` (built): the migration (`review_events.run_id`, the `study_sessions` columns), saving them (an answer's
  `runId` and a session's `run`), reading finished runs, and carrying the new fields through sync and restore. The server
  migration must be applied before an app with this code syncs, since it sends and reads the new columns.
- `src/features/contrarreloj` (built): the tile on Inicio, the setup screen, the run screen with its three boards, and the results.
  `src/app/contrarreloj` holds its route files only.

**Build order (one pull request each, all merged 29 November 2026):** 1. this plan and the design section; 2. `src/core/contrarreloj` with its tests;
3. the data (migrations, saving, sync, restore, privacy policy); 4. the tile on Inicio, the setup screen, Sí o no on
the 60-second clock and the results (the first playable version, tried on the A22); 5. Elige entre 4 and Une las
parejas; 6. the Recarga clock; 7. the checks the shipping bar asks for (long text, largest font, TalkBack, dark, reduce
motion, the A22 5G at 60 fps).

## Mis mazos: the learner's own decks (decided by Lars, 17 December 2026; not built)

A **Premium** learner can make their own decks, as in Anki: create one from nothing, import one from CSV or an Anki
`.apkg`, edit and delete its cards, share a private copy by link, and study it with FSRS and the games Lyra already has.
It is a separate mode, **Mis mazos**: a deck never enters the path, the stars, placement, Repaso or Contrarreloj, and the
path stays the same for every learner. **It ships only in test builds**, never in 1.0.0 (Lars): the whole feature is
behind a build flag that is on in the `preview` and development profiles and off in production.

### A card is a word

A card has the shape of a pack word, not Anki's free front and back, so every game works on it unchanged:

- **Fields:** `term` (target language, required), `translations` (one or more, all accepted, the first shown; required),
  `hint`, `example`, `exampleTranslation` (only with `example`), `image` (one), `audio` (the term) and `exampleAudio`.
  The same rules as `parsePack`: a hint for senses, an example translation only with an example.
- **A deck declares its target language and its learner's language** (BCP 47, chosen when it is made, never changed
  afterwards). The typing check, the games and the interface read them from the deck, never assume a pair.
- **No reverse cards, cloze or text formatting** for now (Lars). One card is one word, as one pack word is one sense.
- **The games pick themselves.** The registry already serves each item only to games that can show its word: a card
  without an example never reaches Completa la frase or Ordena la frase, one without audio never reaches Escucha y elige.
  Wrong options come from the same deck, so a deck is studied from **4 cards** on.
  Ordena la frase only takes examples marked `one` (Data, Example word order), which a learner's card never is, so it is
  left out of Mis mazos. `GameResult`, the exercise types, `rateResult` and the FSRS parameters do not change.

### Studying a deck

- **A new card is taught in the three rounds** with one rating, exactly as a new word on the path (`rateResult`). Due
  reviews come first, then new cards in the deck's order.
- **New cards per day** is a setting of each deck, as in Anki (default 10). It counts the deck's cards first answered on
  the learner's local date, derived from events, never stored as a counter.
- **The answers go to their own append-only table, `deck_review_events`**: the same columns and rules as `review_events`
  (UUIDv7 id from the device, rating null or one of four, exercise type, local date, never updated or deleted) with
  `card_id` in place of `word_id` and no `pack_version`. `review_events.word_id` references `words`, and everything the
  path, the stars and Stats derive reads that table, so keeping deck answers apart means none of them changes. Card state
  is rebuilt by the same `replayEvents` in `src/core/learning` from a deck card's events, each time it is needed: there is
  no cached card table for decks. The session runner and screen reach words, cards and answers through a `WordStore`
  (`src/features/games/word-store.ts`), which is either the installed packs or one deck.
- **Counts for the streak, the daily goal and Misiones** (Lars). A finished deck session writes its `study_sessions` row
  like any session, with the deck's languages and a new nullable `deck_id`; the daily goal and the quest facts add the
  rated deck answers of the day. Contrarreloj on decks is a later, low-priority feature (logged in Notion).
- **Editing a card keeps its progress** (Lars): the card id stays, so its events still apply. Only a card that is deleted
  stops being asked.

### Making and changing decks

- **Tables:** `decks` (id, owner, name, target language, learner's language, new per day, `created_at`, `updated_at`,
  `deleted_at`, the share origin if it is a copy, whether it holds `.apkg` content) and `deck_cards` (id, deck id, position, the fields above, media paths,
  `updated_at`, `deleted_at`). UUIDv7 ids from the device. These rows are **content the learner owns**, so unlike events
  they are edited: on sync the later `updated_at` wins, row by row.
- **Delete is a trash of 30 days** (Lars): deleting a deck or a card sets `deleted_at`, the trash lists them and can
  restore them, and after 30 days the server removes them and their media for good (a scheduled job). The phone never
  hard-deletes; their events stay, as every event does.
- **Images:** from the gallery only, through expo-image-picker (no camera). **Audio:** recorded with the microphone
  (expo-audio's recorder) or chosen as a file. The microphone permission is asked only when the learner first taps
  record; refusing it leaves file upload working.
- **Limits (to tune later):** 2,000 cards per deck, 1 MB per image or clip, 30 s per recording. A chosen image is scaled
  to 640 px on its long side and stored as JPEG before it is kept; one that cannot be read is refused with a clear message.
- **Offline first:** a deck is made, edited and studied offline; rows and media upload when there is a connection,
  as events already do. Media lives in a private Storage bucket under the owner's id (RLS: the owner only) and is kept
  on the phone, so studying never needs the network. `audioSource` stays the only place that turns a stored path into a
  playable clip; images get the same single function (`deckImageUri`). An image is a row of `deck_images` on the phone
  and `<account id>/<image id>.jpg` in the `deck-images` bucket; it never changes, a new picture is a new id, and the
  card's `image_id` says which one it shows. Images sync after the cards, and the same pass removes from the bucket the
  ones no card has shown for 30 days of trash or since they were replaced (the scheduled job cannot delete Storage files).

### CSV and Anki import, CSV export

- **CSV:** UTF-8, a header row naming the columns (`term`, `translations` with `;` between answers, `hint`, `example`,
  `example_translation`). A preview shows the first rows and every row that will be refused (missing term or
  translation, over the limit) before anything is stored. **Export** writes the same CSV, text only; media stays out of
  the file.
- **Anki `.apkg`:** an `.apkg` is a zip with a SQLite collection and its media. Anki 2.1.50 and later write the
  collection compressed with zstd (`collection.anki21b`) beside an old-format stub, and a media list in protobuf; both
  formats are read (to confirm on real decks before building). The learner **maps the note's fields** (which one is the
  term, the translation, the example) with a preview; HTML is stripped to plain text, the first `[sound:…]` becomes the
  audio and the first `<img>` the image. **Anki's review history is not imported:** each card starts new, so every event
  stays one Lyra answer. The deck is the learner's own and is never redistributed by Lyra (`CLAUDE.md`, Content).
- **New dependencies (approved by Lars, 17 December 2026):** a zip reader (fflate) and a zstd decompressor (fzstd), both
  pure JavaScript; expo-document-picker to choose CSV, `.apkg` and audio files; expo-file-system if it is not already
  a direct dependency. expo-sqlite (installed) opens the unpacked collection. Recording turns on expo-audio's microphone
  options in `app.json`, so the feature needs a development build.

### Sharing a private copy

- **By link** (Lars): the owner makes a share link for a deck; whoever opens it gets **their own copy** (new ids, their
  own progress, edited freely, unaffected by later changes to the original). The receiver must be Premium too.
- A `deck_shares` row (id, deck id, an unguessable token, `created_at`, `revoked_at`) backs the link; the owner can revoke
  it. Copying runs on the server (an Edge Function, because it copies Storage media between owners): it checks the token,
  that the receiver is Premium, and copies the deck as it is at that moment.
- **A deck imported from an `.apkg` cannot be shared** (Lars, 17 December 2026): it is content Lyra did not make, and
  copying it to another account through Lyra's servers would be redistribution. The deck stores whether it has ever received cards
  from an `.apkg`, a flag that can be set and never cleared, and the server refuses to create or use a share link for a
  flagged deck. The flag is reported by the app, so it stops the ordinary case and cannot stop a modified client.

### Premium

- **No payments yet.** Premium is an entitlement on the server: a `premium_until` date per account in a table the
  learner can read but never write (RLS), set by Lars by hand for testers. Play Billing (or RevenueCat) is its own
  project, with its own approval.
- **The server enforces it:** RLS refuses inserts and updates to `decks`, `deck_cards`, `deck_shares` and media for an
  account without an active entitlement; the app's checks are only for the interface. **Deleting is never gated:** the
  owner can set `deleted_at` on their decks and cards and revoke their share links with or without Premium, and the
  locked screen offers it, because the terms promise they can delete their content at any time.
- **When it ends, Mis mazos locks** (Lars): decks can be neither studied nor edited. The phone keeps the last
  `premium_until` it read and locks once that date passes, even offline. **Locking deletes nothing:** renewing brings
  every deck back with its progress. This is the one exception to "Offline study is never behind a paywall" (Pack
  distribution), which stays true for Lyra's own packs.

### Privacy, terms, deletion

- **Privacy policy** (same pull request as the data): decks, cards, the learner's images and recordings, deck answers,
  share links, the Premium date; the microphone permission and that recordings are stored privately and synced.
- **Terms** (Lars, 17 December 2026): the learner's content is theirs, they need the right to use what they upload,
  and they can delete it at any time.
- **Account deletion and erasing the phone** remove decks, cards, deck answers, shares and the media in Storage;
  `erasePhoneProgress` and the server's deletion include the new tables.

**Build order (one pull request each):** 1. this plan; 2. the Premium entitlement and the build flag (server table, RLS,
the locked and unlocked states, the Premium date in the privacy policy); 3. decks and cards with text only: tables, migrations, create, edit, trash, sync, the
privacy policy and terms; 4. studying a deck (`deck_review_events`, new per day, the games, streak, daily goal,
Misiones); 5. images; 6. audio (recording and files, microphone permission); 7. CSV import and export; 8. `.apkg`
import; 9. share links; 10. the checks the shipping bar asks for (long text, largest font, TalkBack, dark, reduce
motion, the A22 5G at 60 fps).

## Data

- **Part of speech** (29 November 2026): each pack word may say what kind it is (`noun`, `verb`, `adjective`, `adverb`,
  `other`), tagged by the sense of its first translation in the pack folder's `parts-of-speech.txt`. Choice games offer
  wrong answers of the same kind first and fill with others only when there are too few. Stored in
  `words.part_of_speech`; content only, so nothing about it is synced.
- **Citation form** (29 November 2026): `pack.meta.json` may name a template per part of speech (`"verb": "to {term}"`);
  the build writes each such word's `citationForm`, stored in `words.citation_form`. `term` stays the form used in
  sentences, so ids, examples and the typing check keep working on it.
- **Example word order** (decided by Lars, 6 December 2026; not built): Ordena la frase (`design/DESIGN.md` §14) rebuilds
  a word's example from its words and accepts only the order written in the pack, so an example whose words can also go
  in another right order ("Please stand here" / "Stand here, please") must never be used by it. The pack folder records
  each checked example in `word-order.txt`, one line per word, `word id | one` or `word id | free`, with `#` comments,
  as `soundalikes.txt` does; the build refuses an unknown id or verdict. The build copies the verdict into the word as
  `exampleOrder: 'one' | 'free'` and leaves it out for a word not listed. Stored in `words.example_order` (a new
  nullable column, so a migration); content only, so nothing about it is synced. The game takes only words whose
  example order is `one`, so an example nobody has checked is never used, and the review can land in pieces. Checking is a
  human review, done in the word review sheet (one more column). A content script may suggest candidates (examples with a movable adverb or time phrase), but a person
  decides. A pack whose target language does not write spaces between words gives each example's tiles in its data
  (`exampleTiles`, the example cut into words); that field is specified only, and built with the first such pack.

- **Word packs**: versioned content per (target language, learner's language): word, translations, example, audio, image,
  source and license for each. Word ids are stable across versions. A small starter pack ships inside the app so the very
  first session works without a connection; other packs download.
  The file format (version 3) is defined in `src/core/packs/types.ts` and checked by `parsePack`, which rejects a pack
  with a missing source or license for any kind of content it uses. A pack lists its `chapters` in teaching order, each
  with its word ids, and every word is in exactly one; `importPack` stores each word's chapter and its place in that
  order, and the app reads words by it (never by `rowid`). One word is one sense: two senses of a term are two
  words with their own ids and cards. The `translations` of a word are equivalent answers (synonyms, regional variants),
  all accepted. A word may carry a `hint` that tells its sense apart; `findAmbiguousWords` lists the words that clash, so
  a text game shows the hint for those and an image game ignores it. Examples need an `example` source: the en-es pack
  takes its English sentences from Tatoeba's CC0 export and keeps their ids in `examples.txt`. `importPack` (`src/data`) installs a pack or a newer
  version in one transaction: words are upserted by their stable id, words dropped from a newer version are soft-deleted,
  and a word id already used by another pack is refused.
  **Audio**: a word has `audio` (the term), `exampleAudio` (the sentence) and `exampleSlowAudio` (the sentence said at half
  speed, 29 November 2026), paths inside the pack folder. The en-es clips are
  generated locally with Kokoro by `content/scripts/generate-audio.py` (voice and license recorded in the pack's `audio`
  source); `npm run build:pack` finds them on disk and writes `src/data/bundled-audio.ts`, the static table Metro needs.
  `audioSource(packId, path)` in `src/data` is the only place that turns a stored path into something playable, so a
  downloaded pack (phase 6) changes that function and nothing that plays audio.
- **Chapters (decided and built 25 November 2026; replaced by Word groups and the path, above)**: a pack's words are
  grouped by **topic** (house, sports, food, travel, body, weather…; start with about 15–20) and cut into numbered
  **levels** of 20 words, easiest first (Casa 1 is the easiest, Casa 7 the hardest; the number of levels follows the
  topic's size). A level is a chapter and a constellation (`design/DESIGN.md` §9).
  - A topic with fewer than 20 words is merged into a related topic or becomes one short level.
  - Each word has exactly one primary topic. Secondary tags may come later, for review modes only, never for teaching.
  - **Verbos, Adjetivos and Conectores** are leftover topics: a word goes to a concrete topic when one fits ("eat" to Food)
    and only falls into these when none does.
  - **Teaching order:** every topic's level 1 first (ordered by usefulness), then the level 2s, and so on, so easy words
    from every topic come first. The new words of one session come from a single chapter; a gap is filled with reviews or
    the session is shorter. The learner cannot pick a chapter yet.
  - **Published levels are never re-cut.** A word added later joins a new level at the end of its topic. Word ids stay
    stable, so events and cards never break.
  - **Difficulty** orders the words inside a topic: frequency rank is the main signal, plus word length and whether the
    word is a cognate of the learner's language (so the order belongs to the language pair). CEFR level joins it only if an
    openly licensed list exists for the language; none is known for English today.
- **Content pipeline** (`content/`, scripts separate from app code, generated data in `content/packs/<pair>/`): headword
  extraction, frequency cross-check, topic and part-of-speech tagging (LLM-assisted, structured JSON, ambiguous words
  flagged for manual review), difficulty scoring, sorting and chunking into levels, then import. Every stage is
  re-runnable, parametrized by language and its output is human-reviewable (as `glosses.txt` and `REVIEW.md` are today)
  before it enters the database. Headwords come from an open frequency list; the sourcing and license rules are in
  `CLAUDE.md` (Content) and every dataset is recorded in `content/LICENSES.md`.
- **Data model direction (to document, not implement yet)**: `words`, `topics`, `chapters` (language pair + topic + level)
  and `chapter_words` (chapter, word, position). Rows keep UUIDv7 ids, soft deletes and no autoincrement, so the same tables
  can live in Postgres and sync later. This replaces ordering new words by `rowid`: a word's place comes from its chapter
  and position, which also fixes devices that already hold an older pack version.
- **cards**: one per word the learner studies, holding derived FSRS state (rebuildable from events).
- **review_events**, append-only: id (UUIDv7 from the device), card/word id, exercise type, rating (null for a placement
  test answer, which schedules nothing), correct, hints,
  response time, `answered_at`, local date, device id, pack version, and the nullable `run_id` of the timed run it belongs
  to (Contrarreloj).

## Placement test (decided by Lars; built 27 November 2026, on word groups since 28 November 2026)

> What the learner sees, and Lars's decisions, are in `design/DESIGN.md` §14 ("Prueba de nivel"). The two Supabase
> migrations must be applied before a build with the test is used signed in. Not yet tried on the A22 5G.
> Checked with Graphify at `611767d`: `rateResult` is called only by `answer`; `replayEvents` by `storePage`
> (`event-download.ts`); `planSession` by `planNextSession`. Tests that cover them: `rating-policy`, `answer`, `replay`,
> `event-download`, `event-upload`, `review-repository` and `session-runner`.

**Problem it solves.** "Sé algo" first only asked new words before teaching them:
teaching still starts at the beginning, so a learner who knows 300 words meets them all, 8 a session.

**It searches parts.** Its units are the parts of every group in teaching order (`partsInTeachingOrder`: every group's
first part, then the second parts, and so on).

**The test** (pure, `src/core/placement`, new; no React, no I/O):

- **Items:** words of the installed pack, in Elige el significado's form (word, up to four translations from the same
  pack, plus "No lo sé"). Distractors follow that game's rules. Only pack data is used, so it works offline and for any
  pair: the order it searches is the pack's teaching order, which is already per learner's language (cognates included).
- **Model:** the unknown is `c`, the first part (in teaching order) the learner does not know; `c` goes from 0 to the
  number of parts (all known). For a word in part `k`, P(right | c) = g + (1 − g) · p, where g = 1 / the number of
  tiles shown (the guess rate) and p, the chance of knowing the word, slopes from 0.95 well below `c` to 0.05 well
  above it (a logistic curve, 0.8 per part): nobody knows every word up to a line and none after it. "No lo sé" is a
  wrong answer. The prior over `c` is uniform. After each answer the posterior over `c` is updated (Bayes, a few dozen
  numbers).
- **Next item:** a word from the part at the posterior median (never the "all known" end), the unasked word nearest
  the middle of that part. Given the same answers, the test asks the same words, so it is unit-testable with simulated
  learners. The result is stored as a `placements` row (below), not recomputed from events, which do not record how many
  tiles were shown.
- **Stop:** after at least 12 items once 80% of the posterior lies within 3 neighbouring parts, and after 24 at most.
  Simulated learners (`placement.test.ts`) take 15–19 items, about 1.5–2 minutes at 5–6 s each, on the 21-part and 100-part packs alike. Learners who answer honestly are placed within about a part and almost
  never too high. Learners who guess instead of tapping "No lo sé" are placed too high about 5% of the time, and more than
  3 parts too high under 2% of the time. The checks and their self-correction catch those cases.
- **Result:** the start part is the posterior's 25th percentile, rounded down: when unsure, place lower. Errors are
  cheap either way: too high and the checks below catch it (and self-correct); too low and the learner is taught a few
  words they know.
- It assumes the teaching order runs roughly easiest first. The content pipeline already orders it that way; the soft
  model tolerates the jumps between topic bands.

**Test answers do not feed FSRS; they only place** (decided by Lars). Reasons:

1. A wrong test answer on a word never taught would be rated Again and create a card due tomorrow, from a part far
   ahead, shown as a review without ever being taught.
2. A right answer is one tap among four (25% chance by luck). Rated Good, it would light a star in a constellation the
   learner never studied (🔒 design/DESIGN.md §9).
3. The test chooses words to measure, not to learn. The check later gives each word a real first review in its place.

The cost is about 20 words asked twice (once in the test, once later as a check or taught word).

**How it fits the data rules:**

- **Every test answer is a `review_events` row**, append-only, with its own exercise type (`placement-test`) and the
  usual fields. It uploads and restores like any event.
- **Its rating is null**, and only the rating policy decides that: `rateResult(result, purpose)` takes an
  `AnswerPurpose` (`'study' | 'unrated'`), chosen by whoever asks and never by a board, and returns `null` for
  `unrated`. `answer` is for study answers (event and next card); `unratedAnswer` makes the event only, and
  `saveUnratedAnswer` (`src/data`) stores it without a card and refuses a rated event. `src/core` still never branches
  on an exercise type. FSRS parameters are not touched.
- **Replay skips events with no rating**: no card is created or changed. Replay determinism holds (skipping is
  deterministic); the replay, answer and rating policy tests cover it. The sky's learning order, accuracy and retention
  ignore unrated events.
- **Schema:** `review_events.rating` is nullable. SQLite migration 12 rebuilds the table: every row is copied
  unchanged, `event_uploads` is set aside and put back (foreign keys cannot be switched off inside a transaction), and
  the indexes and append-only triggers are recreated as in migration 1. Postgres migration
  `20261127000000_review_events_unrated.sql` drops `NOT NULL`. `parseServerEvent` accepts a null rating but not a
  missing one. An older app that downloads a null rating rejects that one row and leaves it out, as it does any invalid
  row, so it neither stops syncing nor replays wrongly. It only loses an event that schedules nothing anyway.
- **Stats:** placement events count as activity (a day with a test is a studied day) but not in accuracy or "words
  learned", since the test is designed to be answered wrong about half the time near the edge.

**The result** is the parts before the start part, recorded as `placement` unlocks (The path), together with
an append-only `placements` row saying the test was taken: id (UUIDv7), pack id, pack version, start part id (stored in
the column `start_chapter_id`, which predates groups), source (`test`; `manual` and `from-zero` only on older rows),
`decided_at`, local date, device id. Both are written in one transaction (`savePlacementResult`). A part with an unlock
already is left as it is, so a repeated test only ever opens more. The row syncs like `terms_acceptances` (insert-only
server table with RLS). Sessions read the unlocks, not the row; Home's offer reads the row. `start_level` in
`local_settings` only records what onboarding asked. Both Supabase placement migrations must be applied before a build
with the test is used signed in: without them the server refuses unrated events, and the upload stops at the first one.

**Checks: words of the parts the test opened, inside FSRS.** A word with no card, in a part opened as `placement`, is a
**pending check** (derived: unlocks + cards; nothing else is stored).

- `SessionItemKind` and `ItemRole` have `'check'`. `loadSessionCandidates` splits the words never answered with
  `splitByPlacement` (`src/core/placement`): checks, from the last part the test opened down to the first, and words to
  teach from the open parts. `planSession` takes due reviews (≤ 60%), the next-day words, then checks (≤ half of what is
  left, more only when new words run out) and new words from one group.
- A check is served by the `quick-check` game, which reuses the Elige el significado board with its own exercise type
  (recognition) and takes its wrong meanings from the whole pack. "Ask before teaching" is a property of the item, not of
  the learner: in `planRound`, a missed check gets its GameCard and comes back as a retry.
- **In FSRS a check is an ordinary first review**, with no special case:
  - right → the policy says Good (recognition is capped at Good) → a new card reviewed Good: stability ≈ 3.9 days, due
    in ≈ 4.8 days, Aprendiendo. The review at day 5 is the real confirmation; right again, stability ≈ 11 → Familiar.
  - wrong → Again → the card enters FSRS's learning steps (due again within the day, then day 1, 3, ≈ 9). The word is
    taught on its GameCard at once; its in-session retry is not rated (only first attempts are).
  This is how "Sé algo" first worked for every new word (asked before taught), so the scheduling is nothing new.
- **Self-correction** is derived too: a part whose `quick-check` events show fewer than 60% right once 8 or more were
  answered stops offering checks; its remaining words become new words. Same events, same answer on every device.

**On screen.** The test, the Nivel screen (`/level`, which only offers the test) and Home's one-time offer live in
`src/features/placement`. Words still to be checked are named "Por comprobar" (`loadCheckWordIds`).

## Streak and daily goal (decided by Lars, 27 November 2026; built)

Brought forward from phase 8 because the closed test is judged on day-7 retention. What it looks like is in
`design/DESIGN.md` §14 (Home, "Racha y meta diaria"); this is where its data comes from.

**The streak counts days with a finished session, so finishing is recorded.** Review events have no session id and
cannot say whether a session reached its end (leaving halfway keeps its answers), so the end of a session is stored in
its own append-only table, `study_sessions`, written when the results appear:

- id (UUIDv7 from the device), `started_at` and `completed_at` (UTC), `local_date` (the device's calendar date at
  `completed_at`: a session finished at 00:03 counts for the new day), the number of first-try answers it stored, device
  id, and the target and learner's language of the pack it studied. Only a session that stored at least one answer is
  recorded. "Otra sesión" is a session like any other, and so is a Repaso, even one whose answers were all unrated
  (Repaso, above); the placement test writes no row.
- **Never updated or deleted by the app**, like `review_events` (an append-only trigger), with the same one exception:
  `erasePhoneProgress` erases it too, inside the same transaction. Account deletion cascades it away on the server.
- **Syncs like `placements`:** a server table with RLS in the same migration (a learner inserts and reads only their own
  rows; no update or delete policy), uploaded with `ON CONFLICT (id) DO NOTHING` and downloaded after the answers in each
  sync pass, so trouble with it never holds answers back, and a restored phone keeps its streak. This is new synced data,
  so `legal/pages/privacy.html` changes in the same pull request.
- **Derived, never stored:** the current and best streak come from the set of `local_date`s in `study_sessions` through
  the existing pure `streaks(activeDates, today)` in `src/core/stats`. Home's `StreakChip`, the session results and
  Estadísticas all read it, so they never disagree. No streak number is cached; if one ever is, it is rebuilt from the
  rows.
- **Older history:** sessions finished before the table exists left no row, so a phone's streak starts with its first
  session after the change. Lars wipes the test database before the closed test, so no tester sees this.
- The streak belongs to the learner, not to a language pair: sessions of every pair count toward the same days.
- It also gives the closed test real session counts: `analytics.sessions(gap)` (Analytics, below) guesses sessions
  from pauses between answers and can later read finished sessions from this table instead.

**The daily goal is a count of today's study answers.** The goal (10, 20, 30 or 50; 20 by default) is a local setting
(`daily_goal`, Local settings below), not synced. Today's progress is the number of `review_events` with a rating (study
answers, so placement answers do not count) whose `local_date` is today, whichever device gave them: a pure function in
`src/core/stats` over events, like every other stat. Nothing about the goal is stored per day, so changing the goal
changes how today reads and nothing else; the goal never affects the streak. With a second language pair, today's
progress counts only the answers in the chosen language, while the streak keeps counting every language (decided by
Lars, 1 December 2026; `design/DESIGN.md` §14, Language menu).

## Daily reminder (decided by Lars, 27 November 2026; built)

**Local notifications only** (`expo-notifications`, approved by Lars): the phone schedules them itself, from data it
already has. No push, no token, no server job, and nothing new leaves the phone. A learner without an account gets it
too, and it works offline. Push comes with the features that start on the server (leagues, Community), if they need it.
What it says and where it is offered and set is in `design/DESIGN.md` §14 and §8.

**The plan is pure** (`src/core/reminder`), from what it is given:

- **The time.** A time the learner chose, or the automatic one: the median local time of day of the first finished session
  of each of the last 14 days that have one (one per day, so a long evening counts once), counted from 04:00 so that a
  session after midnight sorts late, rounded to 15 minutes and kept between 08:00 and 22:00. With fewer than 3 such days:
  20:00.
- **The days.** The next 7 days at that time, never one whose time has passed, and not today once a session was finished
  today. Seven and then silence: someone who has stopped opening the app is not chased.
- **The message** of each day (§8 order): a streak still alive on that day, else the reviews due by that time, else new
  words, else no reminder that day. A notification's text is fixed when it is scheduled, so the reviews are those the cards already make due by then,
  and the streak line appears only on the day the run can still be kept.

**Scheduling** (`src/features/reminders`) cancels every scheduled reminder and schedules the plan again, so it is always
safe to repeat: when the app comes to the foreground, when a session ends, and when the setting, the time or the studied
data changes (a restore, an erase). It is the only path that cancels too: turned off, or without the permission, the plan
is empty. Each is a `DATE` trigger on an
Android channel `reminders` (named "Recordatorio diario"), which is created before asking for the permission: Android 13
shows the prompt only once a channel exists. Delivery is inexact on purpose: exact alarms need a permission Android 14
denies by default and Google Play keeps for alarm and calendar apps. Tapping a reminder opens the app. Not on web.
Expo Go on Android rejects creating a channel (expo/expo#53907, found on the A22 on 27 November 2026): the reminder is
then scheduled on the library's default channel. A real build makes its own; check it there.

**Settings** (`local_settings`, never synced): `reminder_enabled`, `reminder_time` (`auto` or `HH:MM`) and
`reminder_offer_seen_at`. No new table: the learned time comes from `study_sessions`.

**Native and legal.** The library adds `RECEIVE_BOOT_COMPLETED` so scheduled reminders survive a restart. The Android
notification icon (a white 96×96 PNG, set through the library's config plugin) is still to do with the release build: it
needs the art and a new binary, and Expo Go shows its own icon. The privacy policy names the notification permission and
says reminders are made on the phone.

## Misiones (decided by Lars, 29 November 2026; built; phone checks pending)

Brought forward from phase 8, like the streak, so the closed test measures retention with it. What it looks like is in
`design/DESIGN.md` §14 (Misiones); this is where its data comes from. **The first version has no currency:** a quest
gives nothing but itself (progress and a moment on the results). Gems, themes and powerups stay in phase 8 and are
designed on top of this, so nothing here may assume them.

**Three kinds:**

- **Daily:** three a day, renewed at the learner's local midnight.
- **Weekly:** two a week, Monday to Sunday in the learner's local calendar.
- **Achievements (logros):** one-time milestones that never reset.

**Everything about a quest is derived.** Which quests are on, their progress, when one was completed and when an
achievement was earned all come from data the phone already has and syncs: rated `review_events`, `study_sessions`,
the learned words and completed parts (`src/core/path`) and `streaks()` (`src/core/stats`). So there is no new
table, no new synced field and nothing new sent; the privacy policy does not change, and a restored phone, or a second
device on the same app and pack versions once synced, shows the same quests, progress and achievement dates. Because
none of it is stored, an achievement may only count things that never shrink (rated answers, sessions, learned words, the
words of a published part), so an update never takes one away. An app update that changes the catalog may change the
quests of the current day and week, which is accepted.

**What was last seen** (for the redesigned screen's motion, `design/DESIGN.md` §14; decided by Lars, 3 December 2026;
built). So that bars fill from where the learner left them and a seal appears once, the phone remembers the progress
the tab last showed (the week's only once its tab has been opened): one `local_settings` row holding, for today's and this week's quests, the date or Monday and each
quest id's progress. It is written when the tab has shown them, never synced, never sent, and nothing is ever derived
from it: it only decides what animates. It is validated on read, and a missing or unreadable value, or another day's or
week's, counts as nothing seen, so the worst case is an animation played again. Erasing this phone's progress removes
it. No migration and no change to the privacy policy.

**The catalog is data in `src/core/quests`:** each template has a stable id, a kind, a metric, a target and, for daily
ones, a tier (easy, medium, hard). Titles are i18n keys in `src/features/quests`, never stored text. Templates are
language-agnostic: no metric names a language, and the counts span every pair the learner studies, as the streak does.

**Choosing without syncing a choice.** The day's three daily quests are one per tier, picked from the catalog by a
deterministic hash of the `local_date`; the week's two by a hash of the week's Monday, so no choice has to be stored. A template that cannot progress (for example "meet new words" when no open part has a new
word) is skipped, judged on the state at the **start** of that day or week (events before it), so the set never changes
halfway through. Targets are fixed numbers in the catalog, not scaled from the daily goal, because the goal is a setting
for one phone and two devices would disagree.

**Quest metrics:** right answers (rated); finished sessions; new words met (a word's first rated answer); words that
moved up a state; days studied this week; a part completed; every game played at least once (by exercise type). Which
games exist is passed in with the facts, since `src/core` cannot read the registry; the quick check is not a game here.

**Achievements** (five families, 19 levels; decided by Lars, 13 December 2026; built), over all history:

| Family | Counts | Levels |
| --- | --- | --- |
| Sessions | finished sessions | 50, 100, 250, 500 |
| Streak | the best run of days with a finished session | 7, 30, 100, 365 |
| Words | words learned (`src/core/keys`) | 50, 100, 250, 500 |
| Answers | rated right answers | 100, 1000, 5000, 10000 |
| Zones | completed parts of zone 1, 2 and 3 | 20, 17, 11 |

A part is completed here as on the path: all its steps done, so a part the placement test skipped counts. **A zone's
target is the number of parts it has in the first pack today, not "the whole zone":** a pack update that adds a topic adds
a part to zone 1, which must not take the medal away. Every target is a fixed number for the same reason.

The first catalog (first session, first part completed, streaks of 7 and 30, 50, 100 and 250 words, a whole part
learned, five games) is replaced. The levels without a family (first session, first part, whole part, games) are dropped,
once, before the first release. Nothing about achievements is stored, so no data changes. The exact numbers are content
to retune with closed-test data.

**Counting rules:**

- Only **rated** answers count. Placement answers and unrated Repaso answers never do, for the reason they do not light
  stars or move the path: practice is never a shortcut.
- A finished session counts exactly as it does for the streak (any `study_sessions` row, a Repaso included).
- Quests never change answers, ratings, what is due or what a session holds. The session planner and `src/core/learning`
  do not know quests exist, and `src/core/quests` only reads their outputs.
- Nothing can be bought, rerolled or skipped. A daily or weekly quest left unfinished simply goes away: no penalty and no
  message about it.

**The moment on the results.** A quest is completed by the answer or session that crossed its target, so the results can
tell which quests this session completed by deriving progress before its first answer and after its end, for the day and
week of the session's `local_date` when it finishes. No "seen" marker is used for this. It is worked out after the
results are on screen, which never wait for it.

**In the code.**

- `src/core/quests` (pure, unit-tested, built): the catalog, `questHistory(scheduler, facts)`, which reads the answers
  once, and `dailyQuests(history, date)`, `weeklyQuests(history, date)` and `achievements(history)`, each returning
  target, progress and the `local_date` it was completed or earned. Tests prove the
  choice is deterministic, only rated answers count, midnight and Monday boundaries, eligibility judged at the start, and
  achievement dates.
- `src/data`: `loadQuestFacts`, one read of the rated events, sessions and learned words the functions need, built on the
  existing readers (`loadPackHistory`, `loadPackKeys`). Learned words, word states and streak days keep their one
  definition in `src/core`; quests never restate them.
- `src/features/quests`: the Misiones screen and the results pills. The tab is no longer "Pronto".
- Derived on focus, never per frame; measured on the A22 5G with a large history (at least 10,000 events) before the pull
  request claims it is fast.

**Build order (one pull request each):** 1. this plan and the design section; 2. `src/core/quests` with its tests;
3. `loadQuestFacts` and the Misiones screen (the tab leaves "Pronto"); 4. quests completed on the session results;
5. the checks the shipping bar asks for (long text, largest font, TalkBack, dark, the A22 5G at 60 fps).

**Redesign build order (one pull request each; all four built):** 1. the quest of the day, the order and the new
section headers; 2. Lyra's card and her lines; 3. the stored last-seen progress and the motion; 4. the medals on
Misiones and the all-achievements screen. The pixel redesign (13 December 2026) replaced the sections and that screen with
three tabs (Diarias, Semanales, Logros) and dropped the quest of the day; `src/core/quests` did not change.

## Local settings (built 25 November 2026)

The learner's choices for one phone (session size, start level, whether onboarding is done, the Ajustes switches, the
daily goal, the theme, whether the placement offer was seen) live in the `local_settings` table: one row per key,
overwritten when the choice changes, read and validated by `src/data/settings-repository.ts`. They are never synced or
sent anywhere. A missing or nonsensical value means the default, so a preference never blocks studying. There is no
setting for the language pair yet: with a second pair, the current pack becomes one, and sessions, Contrarreloj, the path and
parts, the word list, the group screens, the daily goal's count and stats start filtering by it together. Only the streak
stays the learner's, across languages (decided by Lars, 1 December 2026; `design/DESIGN.md` §14, Language menu). Each
pack also names the flag the menu shows for it (data, never a language-to-country map in code).

## Pack distribution (decided 25 November 2026, built after phase 6, when the second language pair arrives)

The app ships one small starter pack; every other pack is downloaded when the learner chooses that language, so a
learner of Norwegian never holds Finnish.

- **On the device there is one SQLite database, not one per language.** A downloaded pack goes through the same
  `parsePack` and `importPack` as the bundled one. Games, screens and `src/core` do not change when a pair is added.
- **On the server (Supabase, already adopted in phase 6):** a small `packs` catalog table in Postgres (target language,
  learner's language, version, size, checksum, sources and licenses; RLS lets anyone read it) and the pack files in
  Storage. The app reads the catalog to list available pairs and downloads one pack file, not word rows one by one, so
  the pack works whole and offline once installed.
- **Audio is the heavy part.** If a pack grows large, its text installs first and the audio is fetched per chapter as the
  learner reaches it. `audioSource` in `src/data` is the only place that knows where a clip lives (bundled or downloaded).
- **Verify before install:** the checksum must match and `parsePack` must accept the file; a failed or interrupted
  download changes nothing and can be retried.
- **Removing a language from the phone** deletes its words and audio files from the device. It never touches
  `review_events`: they are append-only and synced, so downloading the pack again restores the learner's progress by replay.
- **Updates:** a newer pack version installs over the old one as today (stable word ids, dropped words soft-deleted).
- **Offline study is never behind a paywall:** whether some packs become paid later is a business decision that does not
  change this design.

## Sync (phase 6)

Upload unsynced events in batches, inserting them into `review_events` with `ON CONFLICT (id) DO NOTHING` so a repeated
upload is harmless (duplicate ids ignored). **Decided 25 November 2026: the app inserts directly through Supabase's
API, protected by Row Level Security (a learner can only insert their own rows; there is no update or delete), instead
of through an Edge Function.** That is one less thing to deploy and keeps the one idempotent path. An Edge Function comes
when the server must validate or compute something from events (league scores, `CLAUDE.md`). Which events the server has is
kept in the local `event_uploads` table (`review_events` can never be updated, so the mark cannot live on the event).
Uploading runs while a learner is signed in: after signing in, when the app returns to the foreground and when a session
ends; offline or failing just leaves the events waiting.

**Restore (built 25 November 2026).** Before uploading, the same pass reads the account's events it does not have yet:
pages of 500 ordered by the server's own `received_at` (then `id`), after a cursor per account and server table kept in
the local `download_cursors` table (finished sessions are restored the same way). The server's clock is used, not the answer's time, so an event another phone uploaded late is
still read. A trigger stamps `received_at` on insert, whatever the client sent; a new synced table needs that trigger too
(`tooling/server-received-at.test.ts`). Each page is stored in one transaction with the cards it changes and the cursor: events are checked
(`parseServerEvent`), inserted if new, marked as uploaded, and each affected word's card is rebuilt by replaying all of that
word's answers, the phone's own included. Two limits: an event for a word whose pack is not installed on the phone is
left out, so installing a pack later must reset the cursor (to do with pack downloads); and Home shows the restored
progress the next time it comes into view. A new device therefore downloads its events and replays them. Two devices reviewing the same word produce an ordered replay, not a merge
conflict. PowerSync stays the upgrade path if real-time multi-device sync is ever needed: the schema is kept compatible with
Supabase/Postgres and PowerSync (UUIDv7 ids, soft deletes, plain tables), but it is not adopted and phase 6 does not change.

**Terms acceptance.** An account's acceptance of the terms and privacy notice is stored in the append-only
`terms_acceptances` table: the version (the pages' effective date, `TERMS_VERSION` in the app) and when. The phone keeps
it in a local table of the same name until the server has it, and each sync pass sends it before anything else. It is
recorded when a code signs someone in, after they ticked the box on Cuenta. Not built yet: a `review_events` insert
policy that requires an acceptance (a later migration). Before it, learners already signed in need a way to accept, or
their phones would stop uploading.

**Account deletion (server side built 25 November 2026; the screen comes next).** The signed-in learner calls the
`delete_my_account()` Postgres function (`security definer`, executable only by `authenticated`) through the API. It
deletes the learner's `auth.users` row and the cascade removes their rows (`review_events`, `terms_acceptances`, `placements`, `study_sessions`). An Edge Function is not needed. The
function refuses unless the token's `amr` claim shows a sign-in with an emailed code in the last 5 minutes **and** that
sign-in came after the app recorded that it was asking to delete (`request_account_deletion()`, valid 15 minutes), so an
ordinary sign-in is never enough. The app calls `check_account_deletion()` before it removes the profile photo, and
`delete_my_account()` checks again itself. This is the one way events
leave the server; the app still has no delete policy or privilege on `review_events`.

**On the phone (built 25 November 2026).** The screen (design/DESIGN.md, Borrar cuenta) checks a fresh emailed code, calls
the function, then cleans the phone in one transaction and signs out. The learner chooses what happens to what they
studied: *keep* (`forgetAccountSync`: the `event_uploads` and `download_cursors` rows go, so the kept events upload to
the next account instead of counting as already on a server that no longer has them) or *erase* (`erasePhoneProgress`:
also every review event, card, finished session and placement; words, packs and the device id stay). Erasing is the one place the app deletes review
events, at the learner's own request: the append-only trigger is dropped and recreated inside the same transaction, and
a test proves deleting is blocked again afterwards.

## Analytics (built 26 November 2026, for the closed test)

**Decided by Lars (26 November 2026): server only, from the events learners already sync.** The app sends nothing new and
no analytics tool is added. Migration `20261126000000_analytics.sql` puts four SQL functions in an `analytics` schema
that the Supabase API does not expose; only the service role may run them, so they are read from the dashboard's SQL
editor (`select * from analytics.retention();`):

- `retention()`: per cohort (a learner's first `local_date`), how many answered anything on exactly day 1, 7 and 14.
  A day that has not ended yet is null, not zero.
- `sessions(gap)`: each learner's sessions. Events have no session id, so a session is a run of answers with no pause
  longer than `gap` (30 minutes by default).
- `daily_activity()`: per local date, learners, sessions, answers and the median session length (first to last answer).
- `learner_activity()`: per account, first and last day, active days, sessions and answers.

Only signed-in learners upload events, so testers are asked to sign in. Learners without an account are not counted;
counting them would need the app to send something new, which is a larger privacy change and was not chosen. A deleted
account's events cascade away, so it leaves these numbers too. The privacy policy names this purpose (section 3).

## Legal pages (written 25 November 2026)

The privacy policy, terms of use and the web page for deleting an account (Google Play asks for both a policy URL and a
deletion URL that work without the app) live in `legal/`: HTML fragments in `legal/pages`, the shared page in
`legal/template.html`, and every value that appears in more than one place (the responsible person, the contact address,
the effective date, the minimum age, the jurisdiction) in `legal/legal.json`. `npm run build:legal` fills the
`{{placeholders}}` (an unknown one fails the build) and writes static files to `legal/dist` (not committed). They are
published from a separate **public** repository (`lyra-legal`, at the `siteUrl` in `legal/legal.json`) through GitHub Pages, so the Lyra repository stays private: copy
`legal/dist` there. The English pages are the source. `legal/site.test.ts` checks that they build, link to each
other and name the responsible person, the contact address and every company that receives data. Changing what the app
collects or who receives it means changing these pages in the same pull request.

**Translations (9 December 2026).** A language with translated pages has a folder `legal/<code>/` holding its own
`template.html`, its pages in `pages/` and a `legal.json` with only the values that differ from the base ones (the
written effective date, the jurisdiction in that language). The build writes them to `dist/<code>/`, and the code is listed
once in `translations` in `legal/legal.json`; the app's `legalUrl` (`src/features/auth/terms.ts`) opens the page in the
learner's interface language when its code is listed there, and the English page otherwise. Spanish (`es`) has the terms of
use, the privacy policy, the account deletion page and the index page, so every English page has one. A
translation follows its English page section by section (the tests compare the numbered sections), adds no clause and
drops none, and has had no legal review. Any change to an English page, such as a new data field in the privacy policy,
changes every translation of it in the same pull request, and the effective date is changed in each language's
`legal.json` together with `effectiveDate` and `TERMS_VERSION`. Which version prevails when two differ is not decided.

To publish: `npm run build:legal`, clone `lyra-legal` outside this repository, copy `legal/dist/.` into it (the `.` keeps its
`.nojekyll`), check `git status`, then commit and push to `main`; GitHub Pages republishes within a few minutes.

## Web

Later, the same Expo code runs on web as the logged-in app, online-first (expo-sqlite on web is still alpha and needs
COOP/COEP headers). A separate marketing site (Next.js) only if search traffic becomes a real channel.

## Roadmap

Each phase finishes (its "done when" checked on the phone) before the next starts.

**Status:** phases 1–6 are done. Lars checked phase 5 on the A22 5G, and phase 6 (sign-in with an emailed code, upload,
restore on a second device, study in airplane mode) on the A22 5G and the iOS Simulator, on 25 November 2026. Before phase 7
the app needs account deletion and the terms and privacy notice (Google Play requires both). The streak and the daily
goal move from phase 8 to before the closed test (Lars, 27 November 2026; Streak and daily goal above), and so do
quests without gems (Lars, 29 November 2026; Misiones above). The closed test then measures the app with them, not the
learning loop alone.

| # | Phase | Scope | Done when |
| --- | --- | --- | --- |
| 1 | Setup | SDK 58 project, rules (`CLAUDE.md`, lint, tests, CI), a development build on the A22 5G | The app runs on the phone; `npm run check` and CI are green |
| 2 | Engine | `src/core/learning`: types, rating policy, ts-fsrs wrapper, replay, unit tests | Tests prove ratings map correctly and replay rebuilds identical card state |
| 3 | Content and storage | SQLite schema and migrations, a 200–500 word pack (English for Spanish speakers first, in a format any language pair can use) with audio, local import | A pack loads offline and survives app restarts |
| 4 | Design and first game | Design session (DESIGN.md filled in), the shared session runner and the first game (Word Match), saving review events | A 20-item session saves events and schedules next reviews, with touch at 60 fps on the A22 5G |
| 5 | More games and real screens | Two more games on the same runner, then Home, Learn and Stats from real data | Adding a game needs no change to `src/core` |
| 6 | Auth and sync | Supabase Auth, RLS, the sync-events function, restore on a fresh install | Study in airplane mode, reconnect, events appear exactly once; a second device matches |
| 7 | Closed test | Create the Play developer account and recruit testers (deferred until the app is near 1.0.0); Google Play closed test, 12+ testers for 14 continuous days, basic analytics (built: Analytics above), the streak, daily goal, daily reminder and quests (Misiones above) | Day-7 retention and session counts say whether to continue |
| 8 | After validation | XP, more goals; then gems and the store (quests already built); leagues and async PvP; Community (friends, clans, private matches, no free-text chat); then iOS, web, subscriptions | Each ships only after the previous one proves its value |

## Not now

NativeWind, PowerSync, PostHog (until testers exist), Next.js, a monorepo, leagues, PvP, iOS release, web release,
subscriptions.

## One account's progress per phone

What is stored on a phone belongs to one account at a time (decided by Lars, 16 December 2026, after a security review found
that the next account to sign in received the previous one's answers, name and photo). Each account's progress lives on the
server, and the tables on the phone are not partitioned by account:

- The first account to sync becomes the owner (`claimPhone`, a key in `local_settings`). Guest progress goes with it.
- Signing out sends everything first and then erases the phone (`leaveAccount`). If it cannot all be sent, the learner
  stays signed in unless they confirm losing the rest.
- Another account signing in on an owned phone (the owner's session ended without signing out) syncs nothing, and
  `OtherAccountGate` asks: sign out, or erase and continue.
- Sync passes and account changes run one at a time (`exclusively`), and each request of a pass is bound to the account
  that started it (`onlyAs`).
