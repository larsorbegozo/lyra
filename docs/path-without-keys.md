# Proposal: the path replaces keys

**Status: decided by Lars on 10 December 2026 and built, apart from what the sections below mark as open.** The rules
now live in `docs/ARCHITECTURE.md` ("Word groups and the path"), `design/DESIGN.md` §9 and `CLAUDE.md`; this document keeps
the reasoning, the decisions D1 to D10 and the risks. Built: `core/path`, steps of 6 new words, three rounds with one rating,
the planner, the Camino as Inicio, and the removal of keys from the screens, onboarding, quests and copy (#206 to #219).
Review nodes are tracked and block the path (#222). Not built: crossroads (D4, D5) and the gift sheet, the pacing guard (D3), and what the
`/panel` buttons become. The spike that shows the look and its scroll cost was on `lars/iso-path-spike` (90 fps on the A22
in Expo Go).

## Why

A new learner has to understand groups, parts, three free picks, keys, and that parts opened by the placement test also
earn keys. A placed learner starts with many parts open, finishes some in two days, and "earns" keys for what they
already knew, so a key stops feeling like something spent. One rule has to replace all of it, in one sentence:

> Finish a part and the next one opens. Master it and it earns stars.

## The rules

**The path is fixed; the review is not.** Every learner walks the same path. What FSRS decides is what fills each step.

- **Steps (fixed).** A part is cut into steps of `NEW_PER_STEP` new words (6, D7), in the pack's
  word order: 12 words = 2 steps. Words are spread evenly over `ceil(words / NEW_PER_STEP)` steps. A step always teaches the same new
  words to everyone. Steps are computed from the pack, never stored.
- **A step has three rounds (D8).** The same new words come back three times, harder each time: 1 recognise
  (Word Match, Elige el significado), 2 in context or by ear (Completa la frase, Ordena la frase, Escucha y elige),
  3 produce (Escribe la palabra, Escucha y escribe). Reviews due are mixed between the rounds. 6 words x 3 rounds = 18
  exercises, so the session is near a normal size (20) even with no reviews. No clock: difficulty comes from the exercise type
  (a clock exists only in Contrarreloj).
- **One FSRS rating per word per step.** All rounds are stored as events with their exercise type, but the rating policy
  turns them into one rating per word: rounds 1 and 2 are stored unrated (`rating: null`, like Repaso practice), and
  round 3 carries the rating, decided with the earlier rounds known: Again if round 3 is wrong; Hard if an earlier round
  was wrong or a hint was used; Good if clean; never Easy on the first day (today a clean production answer is Easy).
  Checked in the code (10 Dec 2026): `rateResult` rates every answer alone and `answer()` advances the card per event, so
  three rated answers on one day would be three FSRS reviews at zero elapsed time. The new rule only changes
  `rateResult` (it gets the earlier rounds) and the unrated path already exists, so replay stays event-by-event and
  deterministic. It needs unit tests in `rating-policy.test.ts` and a replay test. The learned-on-two-dates count reads
  rated right answers, so it keeps working (one rated answer per word per day). Not checked: ts-fsrs's same-day
  (short-term) defaults, relevant only if the rule is dropped.
- **Reviews ignore topic.** Due words come from any earlier part, most overdue first, so adjectives return inside a verbs
  step. Mixing topics is good for memory and needs no filter.
- **A step is done when its words are taught.** Every word of the step has a rated answer. This is read from the events,
  so it needs no new column and no sync, works on every device, and counts what a learner studied before the path
  existed. It does not wait for a word to reach some memory level, so progress is predictable, like a course, and never
  stuck on "faltan 2". Review nodes are done by a later session (below).
- **The rest of the session is FSRS.** Besides the step's new words, the session holds the reviews due that day (words of
  earlier parts, up to the planner's 60% share) and the next-day words. Session size (10/20/30) changes only the review
  share, never the step's new words. Few reviews due means a session of mostly new words; many means more review.
- **Review steps (fixed position, variable content).** After every second finished part (`REVIEW_EVERY_PARTS`) the path
  holds a review node. It is review only: the weakest words of the parts just finished, picked by FSRS (lowest
  retrievability). It teaches nothing new and holds the path until a session has begun after its parts were taught, or
  all its parts were placed. Built in #222 as a Repaso of its parts' words, derived from events and sessions (no migration).
- **Completed vs mastered.** *Completed* (moves you forward): all the part's steps are done. *Mastered* (a medal, blocks
  nothing): stars from `wordState`, 1 = 80% of its words learned (right on two local dates, the old "finished" rule),
  2 = 80% Familiar or better, 3 = 80% Dominada. Stars follow the current state of the words and can drop (D2)
  until reviews bring them back.

**Order.** Parts follow `partsInTeachingOrder` (every group's first part, then every group's second, and so on), so
topics are interleaved by default. "Empezar" always plays the next step on the path; the learner never has to choose.

**Crossroads.** When a part completes, the path forks: the default part continues the line, and up to two more are offered
beside it (the next part of the same group, or the first part of another group of similar difficulty). Ignoring the fork
takes the default. A part opens by writing one `part_unlocks` row, when the learner chooses it or the path reaches it.

**Placement test.** Parts before the start part show as "Ya lo sabías": their words are checked (quick-check) as today and
their steps are skipped. They earn nothing. The start part is where the path begins.

**Onboarding.** The chooser of three starting groups and the free picks go away. A learner who skips the test starts at the
first part in teaching order.

**Pacing guard (D3).** When the reviews due exceed twice the session size, "Empezar" serves a review-only session
instead of the next step, so parts never open faster than FSRS can keep them fresh. The step stays where it is.

**Reviews outside the path.** Repaso and the daily reviews inside every session keep working as today. Reviews never lock
or close anything.

## Zones

The Camino is cut into 3 **zones** by difficulty (D9), each with its own background and theme. Teaching order is already by
difficulty (every group's first part, then every second part...), so zones are contiguous slices of it, with no new data
in the pack beyond a zone's name and art. By the pack's numbers, first parts are 20, second 17, third 8, fourth 3 (48):

- **3 zones** = first parts (20), second parts (17), third and fourth parts (11). Four zones would have left a last one
  of 3 parts.
- **Hidden until reached.** The screen shows the zones already opened and, past the last open one, only a glimpse of the
  next: a foggy band with a lock, no tiles, no names. The learner never sees the whole road. Earlier zones stay scrollable.
- **Unlocking (D10).** Zone N+1 opens when every part of zone N is completed. So forks choose among the open zone's parts
  only, which also keeps difficulty ordered (the fork is always inside one zone).
- **Placement.** A learner placed high starts in a later zone; earlier zones show as "Ya lo sabías" and can be scrolled
  back to. Their steps are skipped as for any part before the start part.
- **Drawing (A22).** Each zone background is drawn once, static (a Skia gradient with a few shapes, or one bundled image
  per zone), behind the tiles of that zone only. No live blur: the fog over the next zone is a pre-made gradient with the
  lock on top. Backgrounds and zone art are ours (license rule: nothing unknown ships). Not measured yet: the spike has no
  backgrounds, so they need their own fps check.
- Theme of each zone (names, palette, scenery) is an art decision for Lars, not fixed here. Zone palettes come from the
  theme tokens; no literal colors outside `src/ui/theme`.

## What the screens show

- **Camino** (the isometric path of the spike), opened from Inicio (D1; Palabras stays as it is). One
  part = one tile per step, plus the gift. A tile lights when its step is done, with Lyra's pin on the next. Review nodes
  are a different tile shape. The gift opens when the part completes, with a sheet (new words, stars) and the fork. Stars
  sit above the gift. Each group has its category color, so interleaving is visible.
- **Inicio**: Lyra and one big "Continuar" card for the next step (its part, "paso 2 de 4"), plus the Repaso card.
- **Group screen**: no "open a part with a key" button. It shows each part's state, steps and stars.

## Data

- **No new tables and no new columns.** Open, completed and mastered are derived from `part_unlocks`, `review_events` and the cards, as keys
  were. The key balance disappears with nothing stored to undo.
- **No new unlock source and no migration (revised 10 Dec 2026).** Where the learner is on the path is read from the
  answers (`doneNodeIds`) and from the `placement` rows of `part_unlocks`, so the path never writes an unlock. Rows with
  `starter` and `key` stay as history; the app just never writes them again.
- `core/keys` is replaced by `core/path`: `pathState(groups, unlocks, history)` returns open, completed, stars, the
  default next part and the fork options. Unit-tested, including determinism from synced rows alone.
- The privacy policy changes only if the sources list is described there (check in the same PR).

## What goes away

`KeyChip`, `home-keys`, `no-new-words`, the key list (`/keys`), key sheet and bar in the group screen, `key-way`,
`key-progress`, `part-unlock` and the keys parts of the results, the free-pick chooser in onboarding, key strings in
`es/common.json` (about 40), and the `keys` rules in `CLAUDE.md`. Quests keep `partsFinished`, renamed to completed
parts.

## Milestones (one PR each)

1. `core/path` with its tests, beside `core/keys`, nothing wired yet.
2. Data: read the path from answers (`loadIntroducedWordIds`), the planner teaches the next step's words and `pathState` replaces `keyState` there. No migration.
3. Camino screen from the spike, with real data, steps, review nodes, the completion sheet and the fork.
4. Inicio, results and group screen move from keys to the path; remove the key screens.
5. Onboarding and placement; remove the free-pick chooser.
6. Quests and copy, legal check, docs and `CLAUDE.md` rewritten.

## Decisions

Decided by Lars on 10 December 2026:

- **D1** the Camino opens from Inicio; Palabras stays as it is.
- **D2** stars follow the current state of the words and can drop.
- **D3** the review-only pacing guard is in.
- **D7** `NEW_PER_STEP` = 6 (it was 4 at first; Lars chose 6 so 3 rounds fill a session of 20) and `REVIEW_EVERY_PARTS` = 2. Parts hold 10 to 20 words (`pack.json`: 48 parts, median 11), so a
  part is `ceil(words / 6)` steps (2 to 4), words spread evenly (11 words = 6, 5), never a step of one: about 119
  steps and 24 review nodes in the pack.
- **D8** a step is three rounds, and one FSRS rating per word, carried by round 3.
- **D9** three zones.
- **D10** zone N+1 opens when every part of zone N is completed.

Still open:

- **D4. Fork rule inside a zone.** Always offer the same group's next part beside other groups, or only different groups.
- **D5. Changing topic mid-part.** Fork only after completing a part (recommended, simpler), or let the learner leave a
  half-finished part at any time.
- **D6. Old rows.** Keep legacy `key` and `starter` rows as they are (recommended; Lars wipes the test database anyway).

## Risks and what is not checked

- Scroll cost was measured only with still tiles. Lighting tiles, the pin bounce and the gift opening need their own
  measure on the A22.
- Pacing is argued from the planner's rules, not simulated. A replay test with a heavy learner (two sessions a day) should
  come with milestone 2.
- Three groups have a single part, so late forks may offer only one or two choices.
- With ~119 steps, the Camino is long: the tile art and the fork sheet must stay cheap to draw (the spike measured 48 parts).
- A learner who answered all the words of a step in a session they then abandoned has that step done. That is the cost of
  reading progress from answers instead of from finished sessions.
- The art is placeholder: Lyra in the pin is a smiley, the gift is a plain box.
