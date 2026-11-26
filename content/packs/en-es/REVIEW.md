# Review of the en-es pack (English for Spanish speakers)

**Status: not reviewed.** The Spanish meanings and hints in `glosses.txt` were drafted by Claude. Nothing here has been
checked by Lars or a native speaker yet. Do not call the pack finished, and do not publish it, until the boxes are ticked.

How to review: edit `glosses.txt`, run `npm run build:pack`, then `npm test`. Line format:
`term[#sense] | meaning ; variant | hint`.

## Open: some recordings are mispronounced

Lars heard on the A22 5G (26 November 2026) that some word recordings are pronounced wrong. Listening games depend on
it. Known so far: `here`. Note that `here` and `hear` (also `where` / `wear`, `wait` / `weight`, `right` / `write`) are
homophones and Kokoro renders each pair as the very same sound, so a fix to one is a fix to both.

How to review: run `npm run review:audio -- en-es` and open http://localhost:4321 (add `--lan` to open it on the phone
over the same Wi-Fi). It plays every word and example sentence, one at a time, and saves each Good / Bad mark with an
optional note to `audio-review.json` here, so a review can stop and continue another day. It never touches the app or
the learner's progress. A clip rendered again after it was marked shows as "Changed" until it is heard again.

Kokoro has no random sampling, so rendering a bad clip again with the same text and voice should give the same clip:
the text, its phonemes or the voice must change (to be confirmed on the first regeneration).

## Open: some examples use another form of the word

Raised by Lars (26 November 2026): the example of a word should use the word exactly as it is taught ("bring", not
"brought"), because another tense or a plural can confuse the learner. 54 of 391 examples do not:

`other`, `take`, `look`, `want`, `give`, `find`, `child`, `change`, `write`, `try`, `meet`, `seem`, `bring`, `hand`,
`month`, `pay`, `build`, `believe`, `job`, `buy`, `thank`, `spend`, `train`, `allow`, `sit`, `decide`, `class`,
`break#snap`, `drive`, `eye`, `game`, `wait`, `eat`, `draw`, `teach`, `save`, `listen`, `foot`, `animal`, `sport`,
`piece`, `laugh`, `drink`, `plant`, `paint`, `marry`, `mile`, `star`, `fly#insect`, `dog`, `ring#sound`, `dance`,
`rock`, `smile`

Replacing them means new sentences in `examples.txt` (source and license recorded as always), their translations
reviewed, and their recordings rendered again. Until then Completa la frase leaves these words out.

## How ambiguity is handled (decided, no review needed)

- One line per **sense**. `right#correct` and `right#side` are two words, each with its own card and schedule.
- Everything between `;` is **one set of equivalent answers** (synonyms and regional variants, for example
  `coche ; carro ; auto`). Any of them is accepted; the first is the one shown.
- Where two lines share an English word or a Spanish meaning, I wrote a **hint** in Spanish for both. Hints are optional
  for the validator: a text game shows them (`findAmbiguousWords` says which words need one), an image game ignores them.
- Hints start with a capital letter and have no final period (decided by Lars).
- The `#sense` name is part of the word's permanent id. Never rename one after the pack has shipped.

## Check: the hints read naturally in Spanish

Each of these has a hint that text games will show next to the word. Confirm the wording, and that it tells the senses apart.

- [x] `right` (correcto / derecho)  `back` (espalda / de vuelta)  `light` (luz / ligero)  `date` (fecha / cita)
- [x] `ring` (anillo / sonar)  `fly` (volar / mosca)  `break` (romper / descanso)  `play` (jugar / tocar)  `touch` (tocar)
- [x] `hope` / `wait` (esperar)  `strong` / `loud` (fuerte)  `home` / `house` (casa)  `other` / `another` (otro)
- [x] `sure` / `safe` (seguro)  `morning` / `tomorrow` (mañana)  `evening` / `afternoon` / `night` (tarde, noche)
- [x] `look` / `watch` (mirar)

## Check: choices I made to avoid a clash

To keep two English words from sharing one Spanish word, I gave them different Spanish words. Check each is natural, and
tell me if a better Spanish word shared between them (with hints) would teach more.

- [x] `talk` = charlar ; conversar, `speak` = hablar
- [x] `maybe` = tal vez ; a lo mejor, `perhaps` = quizás ; quizá   `also` = también, `too` = demasiado
- [x] `show` = mostrar, `teach` = enseñar   `keep` = mantener ; conservar, `save` = guardar ; ahorrar ; salvar
- [x] `story` = cuento ; relato, `history` = historia   `way` = manera ; modo, `road` = carretera ; camino
- [x] `boy` = chico ; muchacho, `girl` = chica ; muchacha, `child` = niño ; niña
- [x] `job` = empleo ; puesto, `work` = trabajar ; trabajo   `town` = pueblo, `city` = ciudad
- [x] `leave` = irse ; marcharse (no `dejar`), `let` = dejar, `allow` = permitir   `spend` = gastar, `pass` = pasar
- [x] `letter` = carta ; letra, `card` = tarjeta (no playing card)   `middle` = medio, `center` = centro   `rest` = descansar ; reposar

## Check: words I dropped as redundant

`large` (same as `big`), `kid` (same as `child`), `away` (needs several senses). Decided: these stay out.
`guy` (`muchacho`) and `village` (`villa`) were brought back at Lars's request. `guy` and `boy` share `muchacho`, so both
carry a hint.
- [x] Dropped words reviewed.

## Also open

- [x] Example sentences (table of all in `EXAMPLES.md`, reviewed by Lars): every word has one (`examples.txt`). 385 English sentences are copied unchanged from Tatoeba's CC0
      export; six were written for Lyra (source id `lyra`). Tatoeba has no CC0 English-Spanish pairs, so the Spanish is
      my draft, unreviewed like the glosses. Rule decided by Lars: the Spanish always spells out the subject pronoun
      (yo, tú, él, ella, nosotros, ellos) wherever the English has one. Check the sentences read naturally and show the
      right sense; some Tatoeba sentences are informal or odd (internet slang, names). Say which to swap.
- [x] Audio: every term and example sentence has a clip in `audio/`, spoken by Kokoro (voice `af_heart`, US English,
      Apache-2.0), see the `audio` source in `pack.meta.json`. Listen for mispronounced words, odd stress in sentences
      and the two senses of a repeated word (`fly#move`, `right#...`); say which to regenerate. Marked done by Lars on 24 November 2026.
- [ ] Words were picked by hand from the NGSL top ranks: content words only. Say if any common word is missing.
- [ ] Games decide about hints: a text game shows the hint for words `findAmbiguousWords` lists, an image game does not;
      every game accepts every answer in `translations`.

## Check: chapters (topics, levels and cognates)

Drafted by Claude on 25 November 2026. `topics.txt` gives every word exactly one primary topic and marks cognates with
`*`; `chapters.txt` is the result of `npm run build:chapters`: each topic sorted from easiest to hardest and cut into
levels of 20 (a remainder under 10 joins the level before it), then taught level by level across topics, the most
frequent topic first. Difficulty is frequency rank first, plus word length, minus a bonus for cognates
(`content/scripts/chapter-source.cjs`). 21 chapters, 391 words. To change a topic: edit `topics.txt`, then run
`npm run build:chapters -- en-es --force` (only allowed before the pack ships: a published level is never re-cut).

- [ ] Each topic holds words that belong together, and its Spanish title reads naturally (17 topics).
- [ ] Words with no concrete topic fell into `Verbos`, `Adjetivos` and `Conectores y palabras comodín` only. Say if a word
      there has a better topic.
- [ ] Odd fits to look at: `life`, `law`, `war`, `problem` (in Cuerpo y salud and Dinero y trabajo), `marry` (Personas),
      `clothes`, `wear`, `ring#jewelry` (Casa y comida), `computer` (Arte, juegos y ocio), `number` (Escuela).
- [ ] The `*` cognates are right for a Spanish speaker. Say if a word is a false friend or is missing one.
- [ ] The teaching order feels right: it starts with Conectores 1, Verbos 1 and Adjetivos 1 (the most frequent words) and
      ends with Verbos 3. Say if you want a different order (it would be set by hand in `chapters.txt`).
- [ ] The three small chapters (Escuela y estudio, Naturaleza y animales, Colores y formas, 12 words each) are fine as
      they are, or should be merged with a related topic.
