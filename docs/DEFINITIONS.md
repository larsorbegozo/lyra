# Definition games (proposal of 3 December 2026; Elige la palabra built, Escribe desde la definición not)

**Decided by Lars (3 December 2026):** difficulty climbs word by word, with no second mode in Aprender. Elige la palabra
is built with the first 50 definitions and described in `design/DESIGN.md` §14. What follows is the original proposal,
kept for what is left: the other definitions and Escribe desde la definición.

Asked by Lars: games that go from a **definition in the learner's language** (Spanish today) to the **word in the target
language** (English today), so the learner links the word to its meaning and not to a one-word translation. This file is
deleted once nothing is left.

## The two games

| Game | Screen | Recall | Exercise type |
| --- | --- | --- | --- |
| **Elige la palabra** | A definition, four words of the target language in the 2×2 grid | recognition | `definition-choose` |
| **Escribe desde la definición** | A definition, the typing field of Escribe la palabra | production | `definition-type` |

Example: "Pedir algo prestado para devolverlo después" → *borrow*. The translation is not on screen before the answer;
the `FeedbackSheet` then shows the word, its translation and audio as every game does. The prompt line ("¿Qué palabra
es?") is interface text; the definition is content.

## When a word gets them

A definition in the learner's language is easy to read, so recognition can start early.

- **Elige la palabra:** reviews of words still being learned. It takes turns with Completa la frase and Word Match: a
  word gets it unless its latest answer was this one.
- **Escribe desde la definición:** words whose card is in `review`. It joins their existing cycle:

      written from the translation → heard → from the definition → written from the translation → …

  Rule: the latest study answer is a correct one by ear. With listening off, a correct unaided Escribe la palabra takes
  that place.
- A wrong answer is rated like any other and retries in Elige el significado, as today.
- Aprender and Repaso use them through the registry. Contrarreloj does not.
- New words, retries, checks and the placement test never use them.

Both games report the usual `GameResult`, so the rating policy and `src/core` do not change.

## Content

- **We write the definitions** (drafted with Claude, reviewed by Lars), CC BY-SA 4.0 like the rest of the pack, recorded
  in `content/LICENSES.md` and the pack metadata. Wiktionary and WordNet definitions are often harder than the word.
- One definition per word id, so each sense has its own. 65 of the 597 words already have a short Spanish hint
  ("Lo contrario de izquierdo"), a starting point for those.
- Rules for each one, checked by the pack build where a script can:
  - one sentence, about 12 words at most, in plain everyday wording;
  - never contains the word, one of its translations or a form of them;
  - fits no other word that could be offered or typed in its place.
- Source file `content/packs/<pair>/definitions.txt` (`word id | definition`); an optional `definition` on a pack word.
  A word without one never gets these games. Word ids do not change, so no recorded event is affected.
- Needs a pack version bump and a SQLite migration for the new column.
- A definition belongs to a pair: it is written in the learner's language, so each new pair brings its own.
- **Not covered:** no recordings of definitions.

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
2. Is early review the right moment for Elige la palabra, or only words the learner already knows well?
3. Later, for stronger learners, definitions in the target language too? Proposed: not now; nothing here prevents it.
4. A switch in Ajustes to turn definition games off? Proposed: no, until someone asks.
