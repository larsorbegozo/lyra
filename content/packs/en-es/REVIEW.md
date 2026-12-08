# Review of the en-es pack (English for Spanish speakers)

**Status: reviewed by Lars (28 November 2026), not yet by a native speaker.** The Spanish meanings and hints in
`glosses.txt` were drafted by Claude. A new or changed word gets an unticked box here until Lars has checked it.

How to review: edit `glosses.txt`, run `npm run build:pack`, then `npm test`. Line format:
`term[#sense] | meaning ; variant | hint`.

## Recordings: every clip heard and approved (Lars, 26 and 28 November 2026)

Some recordings were mispronounced, which makes a listening game unfair. Lars heard all 782 clips and marked each one (the last 331 words approved in chat, recorded as such)
(`audio-review.json`); the bad ones were rendered differently until every clip passed. How each fixed clip is rendered is
in `audio-fixes.json`:

- Every word: a word said alone came out wrong or robotic, so each is said as "Say this word. Word." and only the word is
  kept (`keepLastPart`). A word starting with a hissing sound ("school", "cheap") blurs that pause, so 9 use
  "Say this word... Word." instead. Lars approved all 391 words this way (27 November 2026).
- A word the converter reads wrongly ("lives" as the plural of "life", past "read" as the present) needs its sounds
  written by hand (`phonemes`). No other change helps.
- Homophones (`here` / `hear`, `where` / `wear`) are the very same sound.

How to review new or changed clips: run `npm run review:audio -- en-es` and open http://localhost:4321 (add `--lan` to
open it on a phone over the same Wi-Fi). It saves each Good / Bad mark with an optional note, and never touches the app
or the learner's progress. A clip that sounds different from when it was marked shows as "Changed" until it is heard again.
Kokoro gives the same sound for the same input, so only a changed text, fix, voice or model changes what you hear.

## Examples use the word as it is taught (rule from Lars, 26 November 2026)

An example uses the word exactly as it is taught ("bring", not "brought"): another tense or a plural can confuse the
learner. The 54 examples that did not were replaced (36 from Tatoeba CC0, 18 written for Lyra) and approved by Lars, and
`content/packs.test.ts` now checks the rule.

## Examples are easy enough for a beginner (rule from Lars, 26 November 2026)

An example is read by someone who does not know English yet: short, common words, no idioms, rare names or gloomy
oddities. 107 sentences were replaced with easier ones and approved by Lars.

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

- [x] Example sentences (table of all in `EXAMPLES.md`, reviewed by Lars): every word has one (`examples.txt`). 368 English sentences are copied unchanged from Tatoeba's CC0
      export; 229 were written for Lyra (source id `lyra`). Tatoeba has no CC0 English-Spanish pairs, so the Spanish is
      Claude's draft, reviewed like the glosses. Rule decided by Lars: the Spanish always spells out the subject pronoun
      (yo, tú, él, ella, nosotros, ellos) wherever the English has one. Check the sentences read naturally and show the
      right sense; some Tatoeba sentences are informal or odd (internet slang, names). Say which to swap.
- [x] Audio: every term and example sentence has a clip in `audio/`, spoken by Kokoro (voice `af_heart`, US English,
      Apache-2.0), see the `audio` source in `pack.meta.json`. Listen for mispronounced words, odd stress in sentences
      and the two senses of a repeated word (`fly#move`, `right#...`); say which to regenerate. Every clip heard again and approved on 26 November 2026 (see "Recordings" above).
- [x] Words were picked by hand from the NGSL top ranks: content words only. Say if any common word is missing.
- [x] Games decide about hints: a text game shows the hint for words `findAmbiguousWords` lists, an image game does not;
      every game accepts every answer in `translations`.

## Check: topics and cognates

Drafted by Claude. `topics.txt` gives every word exactly one primary topic, its group, and marks cognates with `*`.
Difficulty is frequency rank first, plus word length, minus a bonus for cognates (`content/scripts/chapter-source.cjs`).
`chapters.txt`, cut from the same topics, now only sets the order new words are taught in.

- [x] Each topic holds words that belong together, and its Spanish title reads naturally (20 topics).
- [x] Words with no concrete topic fell into `Verbos`, `Adjetivos` and `Conectores y palabras comodín` only.
- [x] Odd fits: `life`, `law`, `war`, `problem` (in Cuerpo y salud and Dinero y trabajo), `marry` (Personas), `computer`
      (Arte, juegos y ocio), `number` (Escuela) stay where they are.
- [x] The `*` cognates are right for a Spanish speaker.

## New words (added 27 November 2026, pack version 8)

206 words were added from the NGSL, mostly from its top 1000, picked by hand: first the frequent words the first pack had
left out (`go`, `know`, `get`, `make`, `see`, `say`, `think`, `time`), then words that fill the
topics. Glosses, hints, topics and examples were drafted by Claude. Lars reviewed them and approved the recordings
(28 November 2026).

- New topics: `Casa y comida` was split into `Casa` and `Comida y bebida`, and `Ropa` (clothes, wear, ring#jewelry and
  8 new words) and `Clima` (hot and cold from Naturaleza, and 10 new words) were added. 20 topics, 32 chapters.
- Chapters were cut again with `--force`, which is allowed only because the pack has not shipped. Chapter ids changed
  (`home-food.1` is gone), so wipe the test database on the phone before trying it.
- Examples: 91 copied unchanged from Tatoeba CC0, 115 written for Lyra. The Spanish follows the subject pronoun rule.
- Recordings: every new word uses "Say this word. Word." (or "Say this word... Word." when it starts with s, sh or ch),
  in `audio-fixes.json`. **Lars approved all 412 new clips** (28 November 2026), and all 1194 clips of the pack are
  approved. Twelve were rendered again on the way: 9 still said their old sentence (generated before the pack was
  rebuilt), and "lives" (`cousin`, `farm`), "an egg" (`egg`) and "at a" (`hospital`) have hand-written phonemes; Lars
  picked the last two from four versions each. After changing a sentence, run `npm run build:pack` **before**
  `generate-audio.py`, which reads the text from `pack.json`.
- Left out on purpose: `do`, `have`, `be` and the other
  function words, `movie` (same as `film`), `photo` (same as `picture`), `difficult` (same as `hard`), `begin` (same as
  `start`), `choose` (same as `pick`), `through` (same as `across`).

Proofread by Claude (28 November 2026, pack version 10): "coger" removed from `catch` (vulgar in much of Latin
America); `happen` accepts "pasar" and `all` accepts "todos ; todas", with hints on `pass` and `everyone`; `up` accepts
"hacia arriba"; `return` is only "devolver"; four Spanish example translations made more natural. Nine examples were
replaced because they were idiomatic, gloomy or odd (`customer`, `lesson`, `some`, `blood`, `hit`, `hospital`, `science`,
`cat`) or the very sentence `game` uses (`fun`). Some other sentences are still used by two words
(for example `go` and `play#game`); they are left as they are for now.

### Check
- [x] The Spanish meanings of the new words, in `glosses.txt` from `go` to `busy` (the end of the file).
- [x] The new hints, and the hints added to old words that now share a meaning: `tell` / `say` (decir), `tell` / `count`
      (contar), `end` / `finish` (terminar), `watch` / `see` (ver), `short` / `low` (bajo), `late` (tarde),
      `season` / `station` (estación), `party` / `match` (partido), `everything` / `all` (todo), `below` / `down` (abajo),
      `earn` / `win` (ganar), `time` / `weather` (tiempo).
- [x] The new topics and their titles (`Casa`, `Comida y bebida`, `Ropa`, `Clima`), and where each new word landed.
- [x] The 206 new examples in `EXAMPLES.md`, easy and natural in both languages.
- [x] The 412 new recordings.

## Check: word groups and parts (added 27 November 2026)

`parts.txt` is the result of `npm run build:parts`: 20 groups in 48 parts, which the app teaches and opens. To rebuild
after changing `topics.txt`: `npm run build:parts -- en-es --force` (only before the pack ships).

- [x] The parts of each group go from easy to hard in a sensible way.
- [x] The three suggested starter groups (`starterGroupIds` in `pack.meta.json`): Verbos, Personas y familia, Comida y
      bebida. Claude chose them.

## Check: parts of speech (added 29 November 2026, pack version 11)

`parts-of-speech.txt` tags every word as noun, verb, adjective, adverb or other, by the sense of its first translation.
Drafted by Claude; **not yet reviewed by Lars**. A wrong tag only changes which wrong answers a game offers.
Worth a look: words that could be two kinds (`end` = final and `plan` are nouns, `open` = abrir a verb, `own` an
adjective, `sorry`, `yes` and `please` other, `before` and `after` adverbs, `during`, `until` and `since` other).

## Check: verb recordings as "to ..." (added 29 November 2026, pack version 12)

The 144 verb word clips were rendered again saying the citation form ("to eat"). **Reviewed by Lars (29 November
2026): all 144 marked ok** in `npm run review:audio`, after six samples (eat, go, live, use, close, read).

## Check: slow sentence recordings (added 29 November 2026, pack version 13)

597 `.slow.m4a` clips: each example at speed 0.5, the slowest the model takes (Lars's choice, 29 November 2026, after
75% clips and a wrong "if"), said after "Say this sentence..." and cut out of it. **Lars heard all 597 (29 November
2026): 568 ok, 29 bad.** 23 of the bad ones were the clips said without the lead phrase (a pause of their own, or
hand-written phonemes).

## Check: re-made slow recordings (added 29 November 2026, pack version 14)

The 29 bad clips were rendered again. **Reviewed by Lars (29 November 2026): all 29 marked ok** in
`npm run review:audio`.

- [x] 23 now use the lead phrase too, cut at the lead's own pause: band, break_pause, brother, build, cousin, egg, farm,
      here, hospital, however, listen, minute, mouth, possible, promise, right_side, sorry, therefore, understand,
      village, whole, worry, yes.
- [x] 6 sounded wrong with that lead, so they say "Now listen to this..." instead (`audio-fixes.json`): center, country,
      end, free, reach, real.

The 8 clips approved without a lead phrase keep that sound through their own entry in `audio-fixes.json`.

## Hint for `watch` (29 November 2026, pack version 15)

Asked by Lars after trying it: the hint "Observar con atención" did not say which "mirar" it is. Now "Como ver una
película". The word id and recordings are unchanged.

## Definitions: first 50 (3 December 2026, pack version 18)

Drafted by Claude for Elige la palabra (`definitions.txt`). Lars read all 50 in chat and approved their tone and level
(3 December 2026); not reviewed by a native speaker. The other words have none yet, so they never get a definition game.

## Word order of the examples (6 December 2026, pack version 19)

For Ordena la frase (`word-order.txt`): whether the English tiles of an example go in only one right order (`one`) or
also in another (`free`). Claude proposed a verdict for each; Lars reviewed the column on the English sentence and his
verdicts are the ones in the file (his first pass judged the Spanish sentence and was redone). 597 verdicts: 511 `one`
and 86 `free`; 510 of the `one` have 3 to 8 words, so those are what the game can use. The 16 words whose English example
Lars replaced in the sheet are in the file too, but the pack still has their old example, so a verdict is `one` only
where Claude judged the old sentence the same way (8 of them) and `free` otherwise. They get Lars's verdicts once the
new examples are applied.

## Reviewed sheet applied (8 December 2026, pack version 20)

Lars's reviewed sheet of 6 December: meanings and accepted variants (mostly more variants, and a second sense of another
word class removed, so "ayudar" no longer also accepts "ayuda"), a few hints, Spanish example translations, and 16 new
English examples, now written for Lyra (`lyra` in `examples.txt`). Word ids are unchanged. Word-order verdicts of the 16
are the sheet's.

- [x] The 32 recordings of the 16 new examples (`.sentence` and `.slow`) were heard and approved by Lars (8 December
      2026): much, though, leave, support, safe, bank, morning, season, hope, mind, happy, patient, fun, bed, square, rain.
