# Review of the en-es pack (English for Spanish speakers)

**Status: not reviewed.** The Spanish meanings and hints in `glosses.txt` were drafted by Claude. Nothing here has been
checked by Lars or a native speaker yet. Do not call the pack finished, and do not publish it, until the boxes are ticked.

How to review: edit `glosses.txt`, run `npm run build:pack`, then `npm test`. Line format:
`term[#sense] | meaning ; variant | hint`.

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
