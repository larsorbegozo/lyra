# Definition games (proposal, 3 December 2026: not decided, nothing built)

Asked by Lars: games about a word's **meaning in the target language**, so a learner understands a word without
translating it in their head. Once decided, this moves into `docs/ARCHITECTURE.md` and `design/DESIGN.md` §14, and this
file is deleted.

## The two games

| Game | Screen | Recall | Exercise type |
| --- | --- | --- | --- |
| **Elige la palabra** | A definition, four words of the target language in the 2×2 grid | recognition | `definition-choose` |
| **Escribe desde la definición** | A definition, the typing field of Escribe la palabra | production | `definition-type` |

No translation is on screen before the answer. The `FeedbackSheet` then shows the word, its translation and audio as
every game does, so the learner can confirm they understood. The prompt line ("¿Qué palabra es?") is interface text;
the definition is content.

Not proposed now: a word with four definitions to pick from. Four sentences do not fit the grid, are slow to read and
need three good wrong definitions per word.

## When a word gets them

Only a word the learner already knows well: its card is in `review`. A definition in the target language is too hard
for a word just met.

They join the existing cycle of a well-known word, which today alternates written and heard:

    written from the translation → heard → from the definition → written from the translation → …

- **Rule:** the card is in `review`, the word has a definition, and its latest study answer is a correct one by ear.
  With listening off, a correct unaided Escribe la palabra takes that place.
- A wrong answer is rated like any other and retries in Elige el significado, as today.
- Aprender and Repaso use them through the registry. Contrarreloj does not.
- New words, retries, checks and the placement test never use them.

Both games report the usual `GameResult`, so the rating policy and `src/core` do not change.

## Content

- **We write the definitions** (drafted with Claude, reviewed by Lars), CC BY-SA 4.0 like the rest of the pack, recorded
  in `content/LICENSES.md` and the pack metadata. Wiktionary and WordNet definitions are often harder than the word.
- One definition per word id, so each sense has its own.
- Rules for each one, checked by the pack build where a script can:
  - one sentence, about 12 words at most;
  - never contains the word itself or a form of it;
  - uses words more frequent or easier than the one it defines;
  - fits no other word that could be offered or typed in its place.
- Source file `content/packs/<pair>/definitions.txt` (`word id | definition`); an optional `definition` on a pack word.
  A word without one never gets these games. Word ids do not change, so no recorded event is affected.
- Needs a pack version bump and a SQLite migration for the new column.
- A definition depends only on the target language, so a later pair teaching the same language can reuse it.
- **Not covered:** a native speaker has not reviewed the pack, and would not have reviewed these either. No recordings of
  definitions.

## Wrong answers

- **Elige la palabra:** the distractor rules of Completa la frase (same part of speech first, never a synonym, never the
  same term).
- **Escribe desde la definición:** the checking of Escribe la palabra. A synonym that fits the definition is the risk:
  another pack word sharing a translation is already answered with "Correcto, pero buscamos otra palabra". A synonym
  outside the pack would be marked wrong, so the definitions are reviewed with this in mind.

## Order of work

1. **Pilot:** definitions for 50 words, for Lars to judge level and tone before the rest are written.
2. Pack field, build checks, migration.
3. Elige la palabra.
4. The remaining definitions (the first pack has 597 words), reviewed in batches.
5. Escribe desde la definición.

## To decide

1. Both games, or only Elige la palabra at first? Proposed: both, in the order above.
2. Is "card in `review`" the right moment, or should definitions wait for Familiar?
3. A "Ver traducción" button before answering, counted as a hint (so at most Hard)? Proposed: not in the first version;
   it brings back the translating this is meant to avoid.
4. A switch in Ajustes to turn definition games off? Proposed: no, until someone asks.
